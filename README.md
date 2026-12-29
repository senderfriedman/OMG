# OMG — childminder setting platform

A web app for Ofsted-registered childminders (clients of The Ofsted Management
Group) to run their setting day to day. Version 1 covers only what the EYFS
statutory framework for childminders requires for daily running.

## What's in version 1

- **Accounts** — one account per setting; the childminder is the owner.
  Each setting only ever sees its own data.
- **Children's records** — name, date of birth, home address, who the child
  normally lives with, key person, allergies, dietary and medical needs;
  parents/carers (address, parental responsibility, legal contact), emergency
  contacts, people allowed to collect, and an optional collection password.
- **Register** — sign children in and out with times; who dropped off and who
  collected. Releasing a child to someone not on their collection list needs a
  confirmation and is flagged in the record.
- **Past days** (from the Register) — the EYFS daily record (children
  present, hours of attendance, key person) for any date, printable. The owner
  can correct an entry; the reason is kept with the record.
- **Dashboard** (home page) — who's here, today's plan and weekly theme,
  today's menu with allergies for children in, and what still needs doing
  (risk check, parents to tell). At the weekend it shows Monday's plan and menu.

- **Medicines** — the parent's written permission for each medicine (who gave
  it, when and how), then a record each time a dose is given and when the
  parent was told. Doses can only be recorded against an active permission.
- **Accidents and injuries** — what happened, the injury and the first aid
  given, and when the parent was told. Serious incidents are flagged for
  Ofsted notification (deadline 14 days after the incident) and the local
  child protection agency, with the dates notified recorded.
- **Development** — observations for each child tagged to the seven EYFS
  areas, with next steps and a filterable learning journey; the progress
  check at age two (prime areas summary, date shared with parents) with a
  reminder when a child aged two to three has none.
- **Menu** — a Monday–Friday weekly menu (breakfast, dinner, fruit & veg,
  snack) that repeats every week, with one-off changes for any date; shown
  alongside every current child's allergies and dietary needs.
- **Planner** — a month calendar and a week view: a theme or focus for each
  week, and each day split into morning and afternoon activities, each
  optionally tagged with EYFS areas,
  with a summary of areas covered that week.
- **Reminders** — the register shows any medicine doses or accidents where the
  parent has not yet been told.
- **Help and support** — quick help, and support cases: anyone in a setting
  can report a problem or request a feature, follow the replies and close the
  case. Only that setting and the OMG team can see its cases.
- **OMG team** — for the email addresses in `SUPPORT_TEAM_EMAILS`: every
  setting's support cases (replies and Open / In progress / Closed status),
  and **Clients and invitations**: create a one-time invitation link for a new
  client (one email address, expires after 7 days, can be cancelled), see
  every setting, and switch a client's access off or on (switching off signs
  everyone in that setting out; records are kept).
- **Daily risk checks** — a quick safety walk-round each day (indoors,
  outdoors, outings) with a starting list the owner can change. Any issue must
  say what was done about it. Past checks can be viewed and printed, and the
  register reminds you until today's check is done.
- **Print documents** — upload PDFs, photos, Word or Excel files (up to 10 MB)
  to open and print or download, with printing instructions (copies, colour,
  double-sided, notes). Files are stored in the database (Render's disk is
  wiped on each deploy) and are checked by their content, not their name.
- **Child photos** — an optional photo on each child's profile, shown on the
  register and elsewhere. The uploader confirms a parent has agreed.
- **Settings** (owner) — the setting's name, address, phone and Ofsted number,
  and its logo (also offered at sign-up).
- **Logo and colours** — the owner uploads the setting's logo; it appears in
  the header and the app's colours are taken from it (buttons are darkened
  automatically so white text stays readable).
- **Meals and sleep diary** — from the register, record what each child ate
  (quick buttons from today's menu, including fruit and veg: all, most, some or
  none), bottles (time and ml), naps and a short note for parents.
- **Daily texts to parents (add-on)** — when a child is signed out, parents who
  have agreed get a text with what the child ate, when and how long they slept,
  and any accident that day. The OMG team switches the add-on on per client and
  sees texts and credits per month for billing. Texts go through ClickSend
  (set `CLICKSEND_USERNAME` and `CLICKSEND_API_KEY`) or The SMS Works (`SMSWORKS_API_KEY`), using plain characters to keep each text cheap. The OMG team page can send a
  test text and lists the latest texts with any error from the text service.
- **Children from SmartSuite** — when OMG approves a family's onboarding in
  SmartSuite, the child is added to their childminder's Child profiles 3 days
  before their first term (from the Funding Record, or the first term after
  approval), with parents, emergency contacts, allergies, medical needs, GP and
  notes about the child. After that, SmartSuite keeps those details up to date;
  the childminder owns start date, key person, dietary needs, collection
  password and who may collect. The app checks every 30 minutes. The OMG team
  links each client on OMG team > SmartSuite, sets term dates, can add a child
  early and sees a sync log. Set `SMARTSUITE_API_KEY` and
  `SMARTSUITE_WORKSPACE_ID`. Nothing is ever deleted.
- **Parent feedback** — the childminder chooses their own survey questions
  (star ratings, yes/no, choices, short or long answers), plus one overall
  rating every setting asks. Parents get an email with a personal link and can
  add their name or stay anonymous; answers aren't linked to the email. It goes
  when the childminder sends it, once a term (4 weeks in) or once a year on a
  chosen date. Results show averages, tallies and comments, with a "You said,
  we did" note. The OMG team sees each client's overall rating (not the
  answers), and it's copied to SmartSuite's Clients & Settings fields
  "Parent Feedback Rating" and "Parent Feedback Responses". Emails go through
  OMG's Google Workspace mailbox (`EMAIL_USER`, `EMAIL_APP_PASSWORD`), showing
  the setting's name as the sender, with replies going to the childminder's
  "Email for parents" in Settings.
- **Inspection readiness** — a guide score shown bottom left on every page,
  with a page listing what to work on by Ofsted inspection area. It combines
  records in the app (child records, collection, register, telling parents
  about medicine and accidents, serious-incident notifications, progress
  check at two) with a checklist the childminder confirms (first aid,
  safeguarding, safe sleep, safer eating, insurance and more). Any
  safeguarding gap holds the result at "Needs attention". It is clearly
  labelled as a guide only, not an Ofsted grade or guarantee. Rules are in
  `src/lib/readiness.ts`; re-check them against the EYFS framework and
  Ofsted's early years inspection toolkit whenever either changes.
- **Invitation only** — new client accounts can only be created from an OMG
  invitation link. `SIGNUP_CODE` exists only to create the first OMG team
  account (for example an "OMG Support" setting); remove it afterwards.

Not included by design: staff clock-in/out and a ratio check. EYFS requires
ratios to be met but not a record of staff hours, so childminders manage
ratios themselves.

> The EYFS requirements here were checked without access to gov.uk. Before
> release, check the child-record fields against the framework version in
> force (September 2026 edition).

## Running locally

Requires Node 20+ and PostgreSQL.

```bash
cp .env.example .env          # set DATABASE_URL and a SIGNUP_CODE for local use
npm install
npx prisma migrate deploy
npm run dev                   # http://localhost:3000
npm test                      # time-zone rules
```

All times are UK local time (Europe/London).

## Deploying

`render.yaml` is a Render Blueprint that creates the app and database in
Frankfurt (EU): in Render choose New > Blueprint and select this repository.
It deploys from `main`.

Any other Node host with PostgreSQL also works. Keep the database in the UK or EU.

- Build command: `npm run build`
- Start command: `npm start` (applies database migrations, then starts on `$PORT`)
- Environment variables: `DATABASE_URL`, `SIGNUP_CODE` only while creating
  the first OMG team account (then remove it), and
  `SUPPORT_TEAM_EMAILS` (comma-separated emails of OMG team members).

## Security

- Each setting's data is scoped by `settingId` on every query.
- Passwords hashed with bcrypt; sessions are random tokens stored hashed,
  sent as an HTTP-only cookie (secure in production), 7-day expiry.
- Sign-in is locked for 15 minutes after 5 failed attempts for an email.
- Security headers on every response; pages are marked noindex.

## Tech

Next.js (App Router, server actions), TypeScript, Prisma + PostgreSQL,
Tailwind CSS. Passwords are hashed with bcrypt; sessions are random tokens
stored hashed in the database, sent as an HTTP-only cookie.
