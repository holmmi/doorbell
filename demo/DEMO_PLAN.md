# Doorbell demo plan (40 min)

Course staff demo of the Heroku deployment. The live demo follows one story:
**a landlord lists a home, a new tenant finds and likes it, the landlord
accepts, and both get each other's contact details.**

Preparation and the laptop checklist are in [README.md](README.md). Account
emails, the password and the values to type are in `demo/.local/accounts.md`
on the demo laptop (created by `node demo/seed.mjs`, never committed).

## Run of show

| Time        | Segment                    | Who                | Screen                      |
| ----------- | -------------------------- | ------------------ | --------------------------- |
| 0:00 – 0:03 | Welcome and formalities    | Staff, whole team  | Landing page, signed out    |
| 0:03 – 0:06 | The problem and the idea   | Narrator 1         | Landing page                |
| 0:06 – 0:22 | Live demo, acts 1–6        | Driver + narrators | Tenant and landlord windows |
| 0:22 – 0:27 | Under the hood             | Tech lead          | Diagram below, GitHub repo  |
| 0:27 – 0:29 | Limitations and next steps | Narrator 2         | This document or a slide    |
| 0:29 – 0:38 | Questions and feedback     | Whole team         | Whatever is asked           |
| 0:38 – 0:40 | Buffer and wrap-up         | Narrator 1         |                             |

Roles: the **driver** only clicks and types, so narrators can keep eye contact
with the staff. One person **takes notes** during feedback. A **timekeeper**
gives a quiet signal at 0:14 (should be in act 4) and 0:22 (start under the hood).
In a small team one person can hold several roles.

If the staff run their own format, keep the order of the acts and shorten
the pitch and the technical part first; acts 2–5 are the core.

## Screen setup

- **Tenant window** (left or first): signed out, on the home page.
- **Landlord window** (right or second): signed in as Lea, on **My listings**.
- Two separate browser profiles, so the two sign-ins do not overwrite each
  other (see README). Zoom 110–125 % if the projector is small.
- Switch windows with Alt+Tab / Cmd+` (or keep them side by side if the
  screen is at least 1920 px wide).
- Reload each window right before you use it: photo links expire after
  15 minutes and show "Photo unavailable" after that.

## 0:03 The problem and the idea (3 min)

- Renting in Finland: long listing portals, messages that never get an
  answer, landlords flooded with contacts from people who are not a fit.
- Doorbell: tenants swipe homes; a like rings the landlord's doorbell; the
  landlord chooses whom to match with; only then do both see contact details.
- Two user roles with their own views: **tenant** (swipe, matches) and
  **landlord** (listings, likes).

## 0:06 Live demo (16 min)

### Act 1 — A visitor looks around (2 min) · tenant window, signed out

1. Point at the filter bar and the swipe card. "No account needed to browse.
   Signed-out visitors get a two-home teaser."
2. **Drag the card to the right.** The sign-up dialog appears: liking needs an
   account. Close it.
3. Scroll once through _How Doorbell works_, the landlord section and the FAQ,
   then show the footer link **Privacy Policy** for five seconds: what is
   stored, who sees what, no cookies or tracking.

### Act 2 — The landlord lists a home (4 min) · landlord window, Lea

1. **My listings**: published homes and drafts with Edit/View. Point at the
   **Likes** badge in the header (4 tenants waiting).
2. **Add listing** and type the values from `accounts.md` (Otaniemi, Espoo,
   Studio, €760, 27 m², "Water €20/month"). _Available from_ defaults to today.
3. **Add photos**: pick the three `demo/photos/live/espoo-otaniemi-studio-*.jpg`
   files. Use **Move later** once to show reordering; the first photo is the cover.
4. Point at **Preview: what renters see** on the right.
5. **Publish listing.** Narrate the progress steps (draft, upload, save,
   publish) and the "Ding dong! Your listing is live." confirmation.
   - Say: photos go straight from the browser to object storage with a
     short-lived signed URL; the server checks each file before attaching it.
     A listing cannot be published without a photo.

### Act 3 — A new tenant signs up and swipes (4 min) · tenant window

1. **Log in → Sign up**, choose **Tenant**, register Oona Saarinen with the
   email from `accounts.md` (for rehearsals use `oona.rehearsal1@...`).
2. The feed now has every published home, ten at a time.
3. Open the **City** filter: **Espoo** is new, because filter choices come
   from published homes. Choose Espoo → Otaniemi. The home Lea just
   published appears with a **New today** badge.
4. **View details →**: photo gallery and all details. **Back to browsing.**
5. **Drag the card right** (the "YUP!" stamp) or press the ✓ button. Show the
   "Ding dong! The landlord can now review your profile." notice.
6. **Clear filters**, choose Helsinki and **drag one card left** ("NOPE").
   Skipped and liked homes never come back to this tenant's feed.

### Act 4 — The landlord decides (2 min) · landlord window

1. Reload. The **Likes** badge went from 4 to 5.
2. **Likes → Waiting for your decision**: Oona is interested in Otaniemi.
   "Before a match the landlord sees only the tenant's name."
3. **Decline** one seeded applicant (Juho → Port Arthur) to show that a
   decline simply removes the card.
4. **Match** Oona. The toast says "You matched with Oona Saarinen." and she
   moves to **Matched tenants** with her email, next to Emma from earlier.

### Act 5 — It's a match (2 min) · tenant window

1. Reload. **Matches** has a badge; open it.
2. The Otaniemi card shows **Matched**. **Contact landlord** reveals Lea's
   email and phone. Click the card to open the details dialog.
   - Say: a like is interest, a match is permission to get in touch. Neither
     is a rental agreement.

### Act 6 — Edit and profile (2 min) · landlord window

1. **My listings → Otaniemi → Edit**: change the rent to 740 and **Save
   changes**. Mention that removing every photo unpublishes the home
   ("Save and unpublish").
2. **Profile**: name and phone can change; email and role cannot. The phone
   number is what matched tenants see.
3. Optional if time allows: on the home page open DevTools (F12) and toggle
   device mode (Ctrl+Shift+M / Cmd+Shift+M) to show the mobile layout.

## 0:22 Under the hood (5 min)

```mermaid
flowchart LR
  B["Browser<br/>React SPA"] -->|HTTPS| N["Nginx<br/>static files, /api proxy"]
  subgraph H["Heroku web dyno (one container)"]
    N --> E["Express API<br/>Node 24, TypeScript"]
  end
  E -->|SQL| P[("PostgreSQL")]
  E -->|"presign, verify, delete"| R[("Cloudflare R2<br/>S3-compatible")]
  B -->|"photo PUT/GET<br/>signed URL, 15 min"| R
  F["Flyway<br/>release phase"] -->|"migrations V1–V5"| P
```

- **Frontend:** React 19 + TypeScript, Vite, MUI, React Router,
  react-hook-form with Zod validation, i18next (every UI string and API error
  is a translation key).
- **Backend:** Express 5 + TypeScript, Zod request validation, bcrypt
  (cost 12) passwords, HS256 JWT valid 6 h, role guards (tenant/landlord) and
  ownership checks on every write.
- **Rules in the database:** one preference per tenant and home, decisions
  only on likes, a match only after an accepted decision (composite foreign
  keys). Decisions lock the listing row, so the first decision wins.
- **Photos:** staged uploads verified with HEAD before they are attached; a
  durable queue deletes replaced or abandoned files later.
- **Deployment:** one container image (Nginx + Node) on Heroku's container
  stack; Flyway runs migrations in the release phase before the new version
  starts; deployed from `main`.
- **Quality:** GitHub Actions runs ESLint + Prettier, about 120 backend tests
  (integration tests use Testcontainers with real PostgreSQL and S3Mock) and
  both builds on every push. API documentation lives in `docs/api/`.
- **Process:** GitHub issues and pull requests with review (70+ of them).

Have the repository open in a tab in case the staff want to see code: good
candidates are `doorbell-backend/src/services/listingInteractionService.ts`
(match transaction), `migrations/sql/V4__listing_preferences_and_matches.sql`
(constraints) and `.github/workflows/ci.yml`.

## 0:27 Limitations and next steps (2 min)

Say these before someone asks:

- No in-app chat or notifications yet; matched users contact each other by
  email or phone. ("Chat directly" on the landing page is the vision.)
- Profile pictures: the storage API is done, but the web app can only show and
  remove a picture, not upload one, and the header avatar does not show it yet.
- Likes, skips and decisions cannot be undone, and homes cannot be deleted
  (only unpublished). This keeps the matching rules simple in this version.
- Landing-page testimonials and some FAQ answers (for example bank-ID
  verification of landlords) are placeholder marketing copy, not features.
- English only, although every string goes through i18next.

Next steps: tenant profiles (introduction, occupation), notifications ("the
ring"), chat, saved searches and Finnish/Swedish translations.

## Questions to expect

| Question                                     | Short answer                                                                                                                                        |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| How do you protect tenants' contact details? | The applicants endpoint returns names only. Email and phone come only from the match endpoints, after the landlord accepts.                         |
| Why signed URLs for photos?                  | Uploads skip the dyno (no large bodies through Heroku), storage keys stay on the server, and links expire after 15 minutes.                         |
| Where is the token stored?                   | In localStorage for 6 hours. Trade-off: no cookies, so no CSRF, but XSS must be prevented; React escapes output and there is no raw HTML rendering. |
| What if two landlords/requests race?         | Decisions and photo changes lock the listing row; the first committed decision wins and a reversal returns 409.                                     |
| How did you test it?                         | Unit tests plus API integration tests against real PostgreSQL and S3Mock containers, run in CI on every push.                                       |
| Why swiping?                                 | Fast, mobile-friendly, and mutual opt-in: landlords hear only from interested tenants and choose whom to match.                                     |
| Accessibility?                               | Like/skip buttons as an alternative to dragging, labelled controls, visible focus styles and a responsive layout.                                   |

## If something goes wrong

| Problem                                     | Do this                                                                                                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App slow on first load                      | The dyno was asleep. Running `node demo/preflight.mjs` 15 minutes before wakes it.                                                                            |
| App down                                    | `heroku ps -a doorbell-demo-app`, then `heroku restart -a doorbell-demo-app`, `heroku logs --tail -a doorbell-demo-app`. Meanwhile play the backup recording. |
| No network                                  | Phone hotspot. Last resort: the backup recording.                                                                                                             |
| Photos show "Photo unavailable"             | Signed links expired. Reload the page.                                                                                                                        |
| Suddenly signed out                         | Sessions last 6 h. Sign in again with `accounts.md`.                                                                                                          |
| Registration fails                          | Sign in as Aino (backup tenant) and continue from act 3, step 2.                                                                                              |
| Publishing fails mid-way                    | Press **Publish listing** again; it resumes from the failed step. If it still fails, show a seeded home's Edit page instead.                                  |
| Oona's like is missing on the landlord side | Reload the landlord window; the Likes page loads on open.                                                                                                     |
