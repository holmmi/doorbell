// Shared helpers for the demo scripts. Uses only Node built-ins (Node 18+).
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const demoDir = dirname(fileURLToPath(import.meta.url))
export const localDir = join(demoDir, '.local')
export const photosDir = join(demoDir, 'photos')

export const DEFAULT_URL =
  'https://doorbell-demo-app-4aded095f66d.herokuapp.com'

// People and homes created by seed.mjs. Emails use the reserved example.com
// domain; Doorbell never sends email. Phone numbers are placeholders.
export const people = {
  lea: {
    role: 'LANDLORD',
    firstName: 'Lea',
    lastName: 'Laaksonen',
    local: 'lea.laaksonen',
    phone: '+358 40 123 4567',
    picture: 'lea.jpg',
    purpose:
      'Main demo landlord. Owns the Helsinki and Turku homes and has pending likes and one match.',
  },
  kalle: {
    role: 'LANDLORD',
    firstName: 'Kalle',
    lastName: 'Korhonen',
    local: 'kalle.korhonen',
    phone: '+358 50 765 4321',
    purpose: 'Second landlord. Owns the Tampere homes.',
  },
  aino: {
    role: 'TENANT',
    firstName: 'Aino',
    lastName: 'Lehtinen',
    local: 'aino.lehtinen',
    phone: '+358 45 222 3344',
    purpose:
      'Backup tenant with an untouched feed. Use it if live registration fails.',
  },
  emma: {
    role: 'TENANT',
    firstName: 'Emma',
    lastName: 'Virtanen',
    local: 'emma.virtanen',
    phone: '+358 44 111 2233',
    purpose:
      'Background tenant: matched with Lea (Kallio) and Kalle (Pispala), pending on Töölö.',
  },
  juho: {
    role: 'TENANT',
    firstName: 'Juho',
    lastName: 'Mäkinen',
    local: 'juho.makinen',
    phone: null,
    purpose: 'Background tenant: pending likes on Töölö and Port Arthur.',
  },
  sofia: {
    role: 'TENANT',
    firstName: 'Sofia',
    lastName: 'Nieminen',
    local: 'sofia.nieminen',
    phone: '+358 40 987 6543',
    purpose:
      'Background tenant: pending like on the Kallio studio, declined for Arabianranta.',
  },
}

export const listings = [
  {
    slug: 'hki-kallio-1rk',
    owner: 'lea',
    city: 'Helsinki',
    neighborhood: 'Kallio',
    rooms: 'ONE_ROOM_AND_KITCHEN',
    rent: 1090,
    squareMeters: 38.5,
    extraCosts: 'Water €25/month',
    availableInDays: 14,
  },
  {
    slug: 'hki-toolo-2rk',
    owner: 'lea',
    city: 'Helsinki',
    neighborhood: 'Töölö',
    rooms: 'TWO_ROOMS_AND_KITCHEN',
    rent: 1480,
    squareMeters: 54,
    extraCosts: 'Water & internet €45/month',
    availableInDays: 30,
  },
  {
    slug: 'hki-kallio-studio',
    owner: 'lea',
    city: 'Helsinki',
    neighborhood: 'Kallio',
    rooms: 'STUDIO',
    rent: 790,
    squareMeters: 24,
    extraCosts: '',
    availableInDays: 0,
  },
  {
    slug: 'hki-arabianranta-3rk',
    owner: 'lea',
    city: 'Helsinki',
    neighborhood: 'Arabianranta',
    rooms: 'THREE_PLUS_ROOMS',
    rent: 2150,
    squareMeters: 78,
    extraCosts: 'Sauna included, water €20/person',
    availableInDays: 45,
  },
  {
    slug: 'tre-kaleva-1rk',
    owner: 'kalle',
    city: 'Tampere',
    neighborhood: 'Kaleva',
    rooms: 'ONE_ROOM_AND_KITCHEN',
    rent: 720,
    squareMeters: 35,
    extraCosts: 'Water €20/month',
    availableInDays: 7,
  },
  {
    slug: 'tre-pispala-2rk',
    owner: 'kalle',
    city: 'Tampere',
    neighborhood: 'Pispala',
    rooms: 'TWO_ROOMS_AND_KITCHEN',
    rent: 890,
    squareMeters: 52,
    extraCosts: 'Weekly sauna shift included',
    availableInDays: 21,
  },
  {
    slug: 'tre-keskusta-studio',
    owner: 'kalle',
    city: 'Tampere',
    neighborhood: 'Keskusta',
    rooms: 'STUDIO',
    rent: 650,
    squareMeters: 26,
    extraCosts: 'Electricity by usage',
    availableInDays: 0,
  },
  {
    slug: 'tku-portarthur-2rk',
    owner: 'lea',
    city: 'Turku',
    neighborhood: 'Port Arthur',
    rooms: 'TWO_ROOMS_AND_KITCHEN',
    rent: 850,
    squareMeters: 48,
    extraCosts: 'Water €22/month',
    availableInDays: 30,
  },
  {
    slug: 'tku-keskusta-1rk',
    owner: 'lea',
    city: 'Turku',
    neighborhood: 'Keskusta',
    rooms: 'ONE_ROOM_AND_KITCHEN',
    rent: 690,
    squareMeters: 33,
    extraCosts: '',
    availableInDays: 10,
  },
  {
    slug: 'tku-nummi-studio',
    owner: 'lea',
    city: 'Turku',
    neighborhood: 'Nummi',
    rooms: 'STUDIO',
    rent: 480,
    squareMeters: 19,
    extraCosts: 'Furnished, internet included',
    availableInDays: 0,
  },
]

// [tenant, listing slug, liked, landlord decision or null]
export const interactions = [
  ['emma', 'hki-kallio-1rk', true, 'ACCEPTED'],
  ['emma', 'hki-toolo-2rk', true, null],
  ['emma', 'tre-pispala-2rk', true, 'ACCEPTED'],
  ['juho', 'hki-toolo-2rk', true, null],
  ['juho', 'tku-portarthur-2rk', true, null],
  ['juho', 'hki-arabianranta-3rk', false, null],
  ['sofia', 'hki-kallio-studio', true, null],
  ['sofia', 'hki-arabianranta-3rk', true, 'DECLINED'],
]

// Typed in the browser during the demo; never created by the scripts.
export const liveListing = {
  city: 'Espoo',
  neighborhood: 'Otaniemi',
  rooms: 'Studio',
  rent: 760,
  squareMeters: 27,
  extraCosts: 'Water €20/month',
  photos: [
    'espoo-otaniemi-studio-1.jpg',
    'espoo-otaniemi-studio-2.jpg',
    'espoo-otaniemi-studio-3.jpg',
  ],
}

export const parseArgs = (argv) => {
  const args = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (!arg.startsWith('--')) throw new Error(`Unexpected argument: ${arg}`)
    const key = arg.slice(2)
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) {
      args[key] = true
    } else {
      args[key] = next
      i++
    }
  }
  return args
}

export const emailFor = (person, gen) =>
  `${person.local}${gen ? `.${gen}` : ''}@example.com`

const statePath = (baseUrl) =>
  join(
    localDir,
    `state-${new URL(baseUrl).host.replace(/[^a-z0-9.-]/gi, '_')}.json`
  )

export const loadState = (baseUrl) => {
  const path = statePath(baseUrl)
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {}
}

export const saveState = (baseUrl, state) => {
  mkdirSync(localDir, { recursive: true })
  writeFileSync(statePath(baseUrl), `${JSON.stringify(state, null, 2)}\n`)
}

export const newPassword = () => `doorbell-${randomBytes(3).toString('hex')}`

export const isoDateInDays = (days) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export class ApiError extends Error {
  constructor(method, path, status, body) {
    super(
      `${method} ${path} -> HTTP ${status} ${typeof body === 'string' ? body : JSON.stringify(body)}`
    )
    this.status = status
    this.body = body
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Small JSON client for the Doorbell API. Retries network errors and 5xx
// responses a few times, which also covers a Heroku dyno waking up.
export const createClient = (baseUrl) => {
  const root = baseUrl.replace(/\/+$/, '')
  const request = async (
    method,
    path,
    { token, body, timeoutMs = 30000 } = {}
  ) => {
    for (let attempt = 1; ; attempt++) {
      let response
      try {
        response = await fetch(`${root}${path}`, {
          method,
          headers: {
            ...(body === undefined
              ? {}
              : { 'Content-Type': 'application/json' }),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: AbortSignal.timeout(timeoutMs),
        })
      } catch (error) {
        if (attempt < 4) {
          await sleep(1000 * attempt)
          continue
        }
        throw new Error(`${method} ${path} failed: ${error.message}`)
      }
      const text = await response.text()
      let parsed = text
      try {
        parsed = text ? JSON.parse(text) : null
      } catch {
        // Plain-text responses such as "Created" stay as strings.
      }
      if (response.status >= 500 && attempt < 4 && method === 'GET') {
        await sleep(1000 * attempt)
        continue
      }
      if (!response.ok)
        throw new ApiError(method, path, response.status, parsed)
      return parsed
    }
  }
  return {
    root,
    get: (path, options) => request('GET', path, options),
    post: (path, body, options) => request('POST', path, { ...options, body }),
    put: (path, body, options) => request('PUT', path, { ...options, body }),
    patch: (path, body, options) =>
      request('PATCH', path, { ...options, body }),
    login: async (email, password) =>
      (await request('POST', '/api/user/login', { body: { email, password } }))
        .token,
  }
}

export const uploadToStorage = async (uploadUrl, bytes, contentType) => {
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: bytes,
    signal: AbortSignal.timeout(60000),
  })
  if (!response.ok) {
    throw new Error(
      `Photo upload failed with HTTP ${response.status}: ${await response.text()}`
    )
  }
}

export const contentTypeFor = (file) =>
  /\.png$/i.test(file) ? 'image/png' : 'image/jpeg'

const color = (code) => (text) =>
  process.stdout.isTTY ? `\x1b[${code}m${text}\x1b[0m` : text
export const green = color(32)
export const red = color(31)
export const yellow = color(33)
export const bold = color(1)
