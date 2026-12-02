#!/usr/bin/env node
// Creates the demo accounts, homes, likes and matches through the public
// Doorbell API. Safe to re-run: existing accounts, homes and choices are reused.
//
//   node demo/seed.mjs                      seed the Heroku app
//   node demo/seed.mjs --url http://localhost:8000
//   node demo/seed.mjs --retire             unpublish the current generation's homes
//   node demo/seed.mjs --gen 2              seed fresh accounts (lea.laaksonen.2@example.com, ...)
//   node demo/seed.mjs --password <pw>      choose the shared demo password (first run only)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import {
  ApiError,
  DEFAULT_URL,
  bold,
  contentTypeFor,
  createClient,
  emailFor,
  green,
  interactions,
  isoDateInDays,
  listings,
  liveListing,
  loadState,
  localDir,
  newPassword,
  parseArgs,
  people,
  photosDir,
  red,
  saveState,
  uploadToStorage,
  yellow,
} from './lib.mjs'

const args = parseArgs(process.argv.slice(2))
if (args.help) {
  console.log(
    readFileSync(new URL(import.meta.url), 'utf8')
      .split('\n')
      .slice(1, 9)
      .join('\n')
  )
  process.exit(0)
}

const baseUrl = typeof args.url === 'string' ? args.url : DEFAULT_URL
const api = createClient(baseUrl)
const state = loadState(baseUrl)
const password =
  (typeof args.password === 'string' && args.password) ||
  process.env.DEMO_PASSWORD ||
  state.password ||
  newPassword()
if (state.password && password !== state.password) {
  console.log(
    yellow(`Using a different password than the one saved for ${api.root}.`)
  )
}
state.password = password

const log = (message) => console.log(message)

const sameListing = (saved, def) =>
  saved.city.trim().toLowerCase() === def.city.toLowerCase() &&
  saved.neighborhood.trim().toLowerCase() === def.neighborhood.toLowerCase() &&
  saved.rooms === def.rooms &&
  Number(saved.monthlyPrice) === def.rent

const listingBody = (def) => ({
  neighborhood: def.neighborhood,
  city: def.city,
  availableFrom: isoDateInDays(def.availableInDays),
  rent: def.rent,
  squareMeters: def.squareMeters,
  rooms: def.rooms,
  extraCosts: def.extraCosts,
})

const photosFor = (slug) => {
  const dir = join(photosDir, 'listings')
  const files = readdirSync(dir)
    .filter(
      (file) => file.startsWith(`${slug}-`) && /\.(jpe?g|png)$/i.test(file)
    )
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  if (files.length === 0)
    throw new Error(`No photos found for ${slug} in ${dir}`)
  return files.map((file) => join(dir, file))
}

const ensureAccount = async (key, gen) => {
  const person = people[key]
  const email = emailFor(person, gen)
  let created = false
  try {
    await api.post('/api/user/register', {
      firstName: person.firstName,
      lastName: person.lastName,
      email,
      role: person.role,
      password,
    })
    created = true
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 409)) throw error
  }
  let token
  try {
    token = await api.login(email, password)
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      throw new Error(
        `${email} already exists with another password. Pass the original with --password, or use --gen <new tag>.`
      )
    }
    throw error
  }
  const info = await api.get('/api/user/info', { token })
  if (info.role !== person.role) {
    throw new Error(
      `${email} exists but is a ${info.role}, expected ${person.role}. Use --gen <new tag>.`
    )
  }
  if (person.phone && info.phone !== person.phone) {
    await api.patch('/api/user/info', { phone: person.phone }, { token })
  }
  // The web app has no picture upload yet, so the avatar is uploaded through the API.
  if (person.picture && !info.pictureKey) {
    const file = join(photosDir, 'people', person.picture)
    const contentType = contentTypeFor(file)
    const upload = await api.post(
      '/api/user/picture/presign',
      { contentType },
      { token }
    )
    await uploadToStorage(upload.uploadUrl, readFileSync(file), contentType)
    await api.patch(
      '/api/user/info',
      { pictureKey: upload.objectKey },
      { token }
    )
  }
  log(
    `  ${created ? green('created') : 'exists '}  ${person.role.padEnd(8)} ${email}`
  )
  return { ...person, key, email, token, id: info.id }
}

const ensureListing = async (owner, def, mine) => {
  let saved = mine.find((listing) => sameListing(listing, def))
  let id = saved?.id
  const actions = []
  if (!id) {
    id = (
      await api.post('/api/listing', listingBody(def), { token: owner.token })
    ).id
    actions.push('created')
  }
  if (!saved || saved.images.length === 0) {
    const images = []
    for (const [index, file] of photosFor(def.slug).entries()) {
      const contentType = contentTypeFor(file)
      const upload = await api.post(
        `/api/listing/${id}/images/presign`,
        { contentType },
        { token: owner.token }
      )
      await uploadToStorage(upload.uploadUrl, readFileSync(file), contentType)
      images.push({ objectKey: upload.objectKey, displayOrder: index + 1 })
    }
    saved = await api.put(
      `/api/listing/${id}`,
      { ...listingBody(def), images },
      { token: owner.token }
    )
    actions.push(`${images.length} photos`)
  }
  if (!saved.published) {
    await api.post(`/api/listing/${id}/publish`, undefined, {
      token: owner.token,
    })
    actions.push('published')
  }
  log(
    `  ${actions.length ? green(actions.join(', ').padEnd(28)) : 'ready'.padEnd(28)} #${id} ${def.neighborhood}, ${def.city} (${owner.firstName})`
  )
  return id
}

const retire = async (gen) => {
  log(bold(`Retiring homes of generation "${gen || 'default'}" on ${api.root}`))
  for (const key of Object.keys(people).filter(
    (k) => people[k].role === 'LANDLORD'
  )) {
    const email = emailFor(people[key], gen)
    let token
    try {
      token = await api.login(email, password)
    } catch (error) {
      log(yellow(`  skip ${email}: ${error.message}`))
      continue
    }
    for (const listing of await api.get('/api/listing/mine', { token })) {
      if (!listing.published) continue
      // Removing every photo is the API's way to unpublish a home.
      await api.put(
        `/api/listing/${listing.id}`,
        {
          neighborhood: listing.neighborhood,
          city: listing.city,
          availableFrom: listing.availableFrom,
          rent: Number(listing.monthlyPrice),
          squareMeters: Number(listing.squareMeters),
          rooms: listing.rooms,
          extraCosts: listing.extraCosts,
          images: [],
        },
        { token }
      )
      log(
        `  unpublished #${listing.id} ${listing.neighborhood}, ${listing.city} (${email})`
      )
    }
  }
}

const writeCheatSheet = (gen, accounts, ids) => {
  const rows = Object.values(accounts)
    .map(
      (a) =>
        `| ${a.firstName} ${a.lastName} | ${a.role === 'LANDLORD' ? 'Landlord' : 'Tenant'} | \`${a.email}\` | ${a.purpose} |`
    )
    .join('\n')
  const roomLabels = {
    STUDIO: 'Studio',
    ONE_ROOM_AND_KITCHEN: '1 room + kitchen',
    TWO_ROOMS_AND_KITCHEN: '2 rooms + kitchen',
    THREE_PLUS_ROOMS: '3+ rooms',
  }
  const homes = listings
    .map(
      (def) =>
        `| #${ids[def.slug]} | ${def.neighborhood}, ${def.city} | ${roomLabels[def.rooms]} | €${def.rent} | ${def.squareMeters} m² | ${people[def.owner].firstName} |`
    )
    .join('\n')
  const liveTenantEmail = `oona.saarinen${gen ? `.${gen}` : ''}@example.com`
  const content = `# Doorbell demo accounts (local file, do not commit)

Generated ${new Date().toISOString()} by \`node demo/seed.mjs\`.

- **App:** ${api.root}
- **Generation:** ${gen || 'default'}
- **Password for every demo account:** \`${password}\`

## Accounts

| Name | Role | Email | Purpose |
| ---- | ---- | ----- | ------- |
${rows}

## Live registration (tenant window)

Register during the demo so the tenant journey starts from zero.

- Name: **Oona Saarinen**, role **Tenant**
- Email for the real demo: \`${liveTenantEmail}\`
- Rehearsals: \`oona.rehearsal1@example.com\`, \`oona.rehearsal2@example.com\`, ... (an email can be registered only once)
- Password: the demo password above

## Live listing (landlord window, as Lea)

| Field | Value |
| ----- | ----- |
| Neighbourhood | ${liveListing.neighborhood} |
| City | ${liveListing.city} |
| Available from | today (default) |
| Rooms | ${liveListing.rooms} |
| Rent / month (€) | ${liveListing.rent} |
| Size (m²) | ${liveListing.squareMeters} |
| Extra costs | ${liveListing.extraCosts} |
| Photos | ${liveListing.photos.map((p) => `\`demo/photos/live/${p}\``).join(', ')} |

## Seeded homes

| ID | Location | Rooms | Rent | Size | Landlord |
| -- | -------- | ----- | ---- | ---- | -------- |
${homes}

Expected starting state: Lea has **4 pending likes** (Emma and Juho on Töölö, Juho on Port Arthur,
Sofia on the Kallio studio) and **1 matched tenant** (Emma, Kallio). Run \`node demo/preflight.mjs\`
to check it.
`
  mkdirSync(localDir, { recursive: true })
  const host = new URL(api.root).host
  const path = join(
    localDir,
    api.root === DEFAULT_URL
      ? 'accounts.md'
      : `accounts-${host.replace(/[^a-z0-9.-]/gi, '_')}.md`
  )
  writeFileSync(path, content)
  return path
}

const seed = async (gen) => {
  log(bold(`Seeding ${api.root} (generation "${gen || 'default'}")`))
  log('Accounts')
  const accounts = {}
  for (const key of Object.keys(people))
    accounts[key] = await ensureAccount(key, gen)

  log('Homes')
  const ids = {}
  for (const key of Object.keys(people).filter(
    (k) => people[k].role === 'LANDLORD'
  )) {
    const owner = accounts[key]
    const mine = await api.get('/api/listing/mine', { token: owner.token })
    for (const def of listings.filter((l) => l.owner === key)) {
      ids[def.slug] = await ensureListing(owner, def, mine)
    }
  }

  log('Likes and decisions')
  for (const [tenantKey, slug, liked, decision] of interactions) {
    const tenant = accounts[tenantKey]
    const def = listings.find((l) => l.slug === slug)
    const landlord = accounts[def.owner]
    const id = ids[slug]
    const label = `${tenant.firstName} ${liked ? 'likes' : 'skips'} ${def.neighborhood}${decision ? `, ${landlord.firstName} ${decision.toLowerCase()}` : ''}`
    try {
      await api.post(
        `/api/listing-interaction/${id}/preference`,
        { liked },
        { token: tenant.token }
      )
      if (decision) {
        await api.post(
          `/api/listing-interaction/${id}/applicants/${tenant.id}/decision`,
          { decision },
          { token: landlord.token }
        )
      }
      log(`  ok    ${label}`)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        log(
          yellow(
            `  kept  ${label}: an earlier, different choice is already saved`
          )
        )
      } else {
        throw error
      }
    }
  }

  state.gen = gen
  saveState(baseUrl, state)
  const sheet = writeCheatSheet(gen, accounts, ids)
  log('')
  log(green(bold('Done.')))
  log(`Demo password: ${bold(password)}`)
  log(`Accounts and live-demo data: ${sheet}`)
}

try {
  if (args.retire) {
    await retire(
      typeof args.retire === 'string' ? args.retire : (state.gen ?? '')
    )
    saveState(baseUrl, state)
  } else {
    const gen = typeof args.gen === 'string' ? args.gen : (state.gen ?? '')
    if (gen && !/^[a-z0-9]+$/i.test(gen))
      throw new Error('--gen must contain only letters and digits')
    await seed(gen)
  }
} catch (error) {
  console.error(red(`\nFailed: ${error.message}`))
  process.exit(1)
}
