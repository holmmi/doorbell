# Doorbell demo kit

Everything needed to demo the Heroku deployment
(<https://doorbell-demo-app-4aded095f66d.herokuapp.com>) from a laptop.

| File                         | Purpose                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| [DEMO_PLAN.md](DEMO_PLAN.md) | 40-minute run of show, demo script, Q&A notes and fallbacks                        |
| `seed.mjs`                   | Creates demo accounts, homes with photos, likes and a match through the public API |
| `preflight.mjs`              | Read-only demo-day check: wakes the dyno, checks data, accounts and photos         |
| `cleanup-qa-data.sql`        | Unpublishes the leftover QA listings (`QaCity…`) on Heroku                         |
| `photos/listings/`           | Photos for the seeded homes (generated placeholders, replaceable)                  |
| `photos/live/`               | Photos uploaded live during the demo                                               |
| `photos/people/`             | Profile picture for the demo landlord                                              |
| `.local/`                    | Created by `seed.mjs`: password and `accounts.md`. Git ignores it.                 |

The scripts need only Node.js 18 or newer: no `npm install`.

## 1. Put the kit on the laptop

```bash
git clone https://github.com/holmmi/doorbell.git
```

```bash
cd doorbell
```

```bash
git fetch origin claude/compassionate-wright-aawx6s
```

```bash
git checkout claude/compassionate-wright-aawx6s
```

In an existing clone, run only the last two commands. Check Node with
`node -v`.

## 2. Remove the QA test data from Heroku (once)

The production database contains published test listings (cities such as
`QaCity91068` and `QaVideoCity4728`). They appear in the City filter and one
of them is among the two homes signed-out visitors see first.
`cleanup-qa-data.sql` unpublishes them (nothing is deleted).

Whoever has the database credentials (Heroku config vars `DB_HOST`, `DB_USER`,
…; see `heroku config -a doorbell-demo-app`) runs it, either by pasting it
into the database provider's SQL console or with `psql`:

```bash
PGPASSWORD="$(heroku config:get DB_PASSWORD -a doorbell-demo-app)" psql "host=$(heroku config:get DB_HOST -a doorbell-demo-app) port=$(heroku config:get DB_PORT -a doorbell-demo-app) dbname=$(heroku config:get DB_NAME -a doorbell-demo-app) user=$(heroku config:get DB_USER -a doorbell-demo-app) sslmode=require" -f demo/cleanup-qa-data.sql
```

The first query lists what gets hidden. Ask the team first if any of those
listings are still needed.

## 3. Seed the demo data (once, ideally a day before)

```bash
node demo/seed.mjs
```

It creates two landlords (Lea, Kalle), a backup tenant (Aino) and three
background tenants, ten homes in Helsinki, Tampere and Turku with photos,
four pending likes for Lea and one match. Re-running it is safe; it reuses
what already exists.

- It prints the shared demo password and writes `demo/.local/accounts.md`
  with every email, the password and the values to type during the demo.
  Print it or keep it on a screen that is **not** projected.
- To choose a memorable password, add `--password <at least 8 chars>` on the
  first run. Use the same option if you seed from another machine.
- Seed at least a day before: homes created today carry a **New today**
  badge, and the demo looks best when only the live listing has one.
- Real photos look better than the placeholders. Before seeding, replace the
  files in `photos/listings/` with landscape JPG/PNG photos you may use,
  keeping the `<home>-<n>.jpg` names (the number of photos per home can vary).
- The three existing real listings in Kamppi and Punavuori stay as they are
  and appear in the feed too.

Then check everything:

```bash
node demo/preflight.mjs
```

## 4. Set up the browser

Each window needs its own sign-in, so use two browser profiles (in Chrome:
profile menu → Add, e.g. "Doorbell tenant" in green and "Doorbell landlord"
in purple). A normal window plus a private window also works.

In both profiles:

- Bookmark the app, hide the bookmarks bar, turn off extensions, close other tabs.
- Turn off "Offer to save passwords" (Chrome: Settings → Autofill and
  passwords → Google Password Manager → Settings) and the breached-password
  warning (Settings → Privacy and security → Security), so no pop-up covers the
  registration in act 3.
- Landlord profile: sign in as Lea. Keep a second tab with the GitHub repository
  for the technical part.
- Tenant profile: stay signed out on the home page.

On the laptop: test the projector adapter, set the display to mirror, turn on
Do Not Disturb and close chat and email apps. Pin `demo/photos/live/` in the
file picker (or copy the three photos to the desktop) so act 2 is quick.

## 5. Rehearse, then reset

Run the whole plan with a stopwatch. Register the tenant as
`oona.rehearsal1@example.com` (each rehearsal needs a new email). Record one
good run with the screen recorder (Windows: Win+Alt+R, macOS:
Cmd+Shift+5) as a backup video.

Likes, decisions and matches cannot be undone, so a rehearsal leaves traces in
Lea's account. Reset to a clean set afterwards:

```bash
node demo/seed.mjs --retire
```

```bash
node demo/seed.mjs --gen 2
```

```bash
node demo/preflight.mjs
```

`--retire` unpublishes every home of the current demo landlords (including
the rehearsal's Otaniemi listing); `--gen 2` creates fresh accounts such as
`lea.laaksonen.2@example.com` with new homes. `accounts.md` is updated: sign in
again in the landlord window. Use `--gen 3` after the next rehearsal, and so on.
Do the last reset a day before the demo if possible, for the badge reason above.

To rehearse without touching Heroku, run the app locally (main
[README](../README.md)) and pass `--url http://localhost:8000` to both scripts.

## 6. Demo-day checklist

**Day before**

- [ ] Last reset done and `node demo/preflight.mjs` reports "All set"
- [ ] Backup recording saved on the laptop desktop
- [ ] Laptop and phone charged, projector adapter packed
- [ ] Someone with Heroku access (`heroku login`, `heroku ps -a doorbell-demo-app`) will be present or reachable

**60 minutes before**

- [ ] Sign in again as Lea in the landlord window (sessions last 6 hours)
- [ ] `node demo/preflight.mjs`

**15 minutes before**

- [ ] `node demo/preflight.mjs` again (also wakes the dyno)
- [ ] `accounts.md` open on a private screen or printed
- [ ] Phone hotspot ready in case the Wi-Fi fails

**2 minutes before**

- [ ] Reload both windows (photo links expire after 15 minutes)
- [ ] Tenant window: signed out on the home page. Landlord window: My listings
- [ ] Do Not Disturb on

## 7. After the demo

If the staff will try the app themselves, leave the demo data in place and
give them the backup tenant's login if they ask. To hide the demo homes later:

```bash
node demo/seed.mjs --retire
```
