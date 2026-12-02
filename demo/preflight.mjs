#!/usr/bin/env node
// Demo-day check. Wakes the Heroku dyno and verifies that the data, accounts
// and local files the demo relies on are in place. Read-only: changes nothing.
//
//   node demo/preflight.mjs
//   node demo/preflight.mjs --url http://localhost:8000
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  DEFAULT_URL,
  bold,
  createClient,
  emailFor,
  green,
  liveListing,
  loadState,
  parseArgs,
  people,
  photosDir,
  red,
  yellow,
} from './lib.mjs'

const args = parseArgs(process.argv.slice(2))
const baseUrl = typeof args.url === 'string' ? args.url : DEFAULT_URL
const api = createClient(baseUrl)
const state = loadState(baseUrl)
const password =
  (typeof args.password === 'string' && args.password) ||
  process.env.DEMO_PASSWORD ||
  state.password
const gen = typeof args.gen === 'string' ? args.gen : (state.gen ?? '')

let failures = 0
let warnings = 0
const ok = (message) => console.log(`${green('  ok  ')} ${message}`)
const warn = (message) => {
  warnings++
  console.log(`${yellow(' warn ')} ${message}`)
}
const fail = (message) => {
  failures++
  console.log(`${red(' FAIL ')} ${message}`)
}
const section = (title) => console.log(`\n${bold(title)}`)
const isJunk = (text) => /^qa|test/i.test(text.trim())
const isLiveDemoHome = (l) =>
  l.city.trim().toLowerCase() === liveListing.city.toLowerCase() &&
  l.neighborhood.trim().toLowerCase() === liveListing.neighborhood.toLowerCase()

const checkImage = async (url, label) => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
    const type = response.headers.get('content-type') ?? ''
    if (response.ok && type.startsWith('image/'))
      ok(`${label} loads from storage`)
    else fail(`${label} did not load (HTTP ${response.status}, ${type})`)
  } catch (error) {
    fail(`${label} did not load: ${error.message}`)
  }
}

console.log(bold(`Doorbell demo preflight: ${api.root}`))

section('App')
const started = Date.now()
try {
  const response = await fetch(`${api.root}/`, {
    signal: AbortSignal.timeout(90000),
  })
  const seconds = ((Date.now() - started) / 1000).toFixed(1)
  const html = await response.text()
  if (!response.ok || !html.includes('<title>Doorbell</title>')) {
    fail(`Front page returned HTTP ${response.status}`)
  } else if (Date.now() - started > 5000) {
    warn(
      `Front page answered in ${seconds} s. The dyno was probably asleep; it is awake now.`
    )
  } else {
    ok(`Front page answered in ${seconds} s`)
  }
} catch (error) {
  fail(`Front page unreachable: ${error.message}`)
}

section('What visitors see')
try {
  const options = await api.get('/api/listing/filter-options', {
    timeoutMs: 60000,
  })
  const cities = options.locations.map((l) => l.city)
  const junk = options.locations
    .flatMap((l) => [l.city, ...l.neighborhoods])
    .filter(isJunk)
  if (junk.length)
    fail(
      `Filter menus contain test data: ${[...new Set(junk)].join(', ')} (see demo/cleanup-qa-data.sql)`
    )
  else ok(`City filter: ${cities.join(', ')}`)
  for (const city of ['Helsinki', 'Tampere', 'Turku']) {
    if (!cities.includes(city))
      fail(`${city} is missing from the city filter. Run node demo/seed.mjs`)
  }
  const liveCity = options.locations.find(
    (l) => l.city.toLowerCase() === liveListing.city.toLowerCase()
  )
  if (
    liveCity?.neighborhoods.some(
      (n) => n.toLowerCase() === liveListing.neighborhood.toLowerCase()
    )
  ) {
    warn(
      `${liveListing.neighborhood}, ${liveListing.city} is already published, so the live listing will not add a new filter choice. Unpublish the rehearsal copy (Edit, remove all photos, Save and unpublish).`
    )
  }

  const feed = await api.get('/api/listing')
  const cards = feed.map(
    (l) => `#${l.id} ${l.neighborhood}, ${l.city} (${l.images.length} photos)`
  )
  if (feed.some((l) => isJunk(l.city) || isJunk(l.neighborhood)))
    fail(`Signed-out visitors see test data: ${cards.join('; ')}`)
  else ok(`Signed-out visitors see: ${cards.join('; ')}`)
  if (feed[0]?.images[0])
    await checkImage(feed[0].images[0].imageUrl, 'First card photo')
} catch (error) {
  fail(`Could not read listings: ${error.message}`)
}

section('Demo accounts')
const tokens = {}
if (!password) {
  fail(
    'No demo password saved for this URL. Run node demo/seed.mjs first, or pass --password.'
  )
} else {
  for (const [key, person] of Object.entries(people)) {
    const email = emailFor(person, gen)
    try {
      tokens[key] = await api.login(email, password)
      ok(
        `${person.role === 'LANDLORD' ? 'Landlord' : 'Tenant  '} ${email} can sign in`
      )
    } catch (error) {
      fail(`${email} cannot sign in: ${error.message}`)
    }
  }
}

if (tokens.lea) {
  section('Lea, the demo landlord')
  try {
    const token = tokens.lea
    const mine = await api.get('/api/listing/mine', { token })
    const published = mine.filter((l) => l.published)
    const noPhotos = published.filter((l) => l.images.length === 0)
    ok(
      `${published.length} published homes, ${mine.length - published.length} drafts`
    )
    if (noPhotos.length)
      fail(
        `Published homes without photos: ${noPhotos.map((l) => `#${l.id}`).join(', ')}`
      )
    const live = mine.filter((l) => l.published && isLiveDemoHome(l))
    if (live.length)
      warn(
        `${liveListing.neighborhood} home from a rehearsal is still published (#${live.map((l) => l.id).join(', #')}).`
      )
    if (published[0]?.images[0])
      await checkImage(published[0].images[0].imageUrl, 'Lea listing photo')

    const pending = await api.get('/api/listing-interaction/applicants', {
      token,
    })
    const expected = ['Emma', 'Juho', 'Sofia']
    const describe = (a) =>
      `${a.firstName} ${a.lastName} → ${a.listing.neighborhood}`
    if (pending.length === 0)
      warn(
        'No pending likes. The Likes page will look empty; re-run node demo/seed.mjs.'
      )
    else
      ok(`${pending.length} pending likes: ${pending.map(describe).join('; ')}`)
    const extra = pending.filter((a) => !expected.includes(a.firstName))
    if (extra.length)
      warn(
        `Pending likes from rehearsal accounts: ${extra.map(describe).join('; ')}. Decline them as Lea before the demo.`
      )

    const matched = await api.get('/api/listing-interaction/landlord-matches', {
      token,
    })
    ok(
      `${matched.length} matched tenants: ${matched.map((m) => `${m.firstName} ${m.lastName} → ${m.listing.neighborhood}`).join('; ') || 'none'}`
    )
    const extraMatches = matched.filter((m) => !expected.includes(m.firstName))
    if (extraMatches.length)
      warn(
        `Matches left from rehearsals: ${extraMatches.map((m) => m.firstName).join(', ')}. Matches cannot be undone; use --gen for a clean set.`
      )

    const info = await api.get('/api/user/info', { token })
    if (info.pictureUrl)
      await checkImage(info.pictureUrl, 'Lea profile picture')
    else
      warn(
        'Lea has no profile picture, so the header shows initials. Re-run node demo/seed.mjs.'
      )
    if (!info.phone)
      warn(
        'Lea has no phone number, so the match contact panel shows email only.'
      )
  } catch (error) {
    fail(`Could not check Lea: ${error.message}`)
  }
}

if (tokens.aino) {
  section('Aino, the backup tenant')
  try {
    const feed = await api.get('/api/listing', { token: tokens.aino })
    const matches = await api.get('/api/listing-interaction/tenant-matches', {
      token: tokens.aino,
    })
    if (feed.length >= 5)
      ok(`Feed has ${feed.length} homes to swipe (max 10 per load)`)
    else
      warn(
        `Feed has only ${feed.length} homes left. Aino has been used in a rehearsal; use a new registration or --gen.`
      )
    ok(`${matches.length} matches`)
  } catch (error) {
    fail(`Could not check Aino: ${error.message}`)
  }
}

section('Files on this laptop')
for (const file of liveListing.photos.map((p) => join(photosDir, 'live', p))) {
  if (existsSync(file)) ok(file)
  else fail(`Missing ${file}`)
}

console.log('')
if (failures)
  console.log(
    red(
      bold(
        `${failures} problem(s) to fix before the demo, ${warnings} warning(s).`
      )
    )
  )
else if (warnings)
  console.log(yellow(bold(`Ready, with ${warnings} warning(s) worth a look.`)))
else console.log(green(bold('All set.')))
console.log(`Reminders: sign in to both windows today (sessions last 6 h) and reload each page right before
showing it (photo links expire after 15 min).`)
process.exit(failures ? 1 : 0)
