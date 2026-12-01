# GuardU

An estate visitor access system for gated estates in Zimbabwe. Residents create
a visitor pass and send the visitor a 6-digit code on WhatsApp. At the gate, a
guard types the code (or scans a QR code) and the app says if it is valid. The
estate manager sees a log of every visit.

This is version 1, being built in small milestones. **Milestone 1** is done:
project setup, the database tables, login, and the three roles (resident,
guard, manager), with seed data for one demo estate.

## Jargon, explained once

- **Repo / repository**: the folder of code tracked by git, hosted on GitHub.
- **Supabase**: a hosted Postgres database plus a ready-made login system
  (called "Auth"). We use it instead of building our own database server.
- **Migration**: a saved SQL file that sets up or changes database tables.
  Keeping these in `supabase/migrations/` means anyone can rebuild the exact
  same database structure from scratch.
- **RLS (Row Level Security)**: a Postgres feature that blocks a database
  query from returning rows it shouldn't. This is what stops one estate from
  ever seeing another estate's data, even if there were a bug in the app.
- **PWA (Progressive Web App)**: a website that can be "installed" on a
  phone's home screen like a normal app. Coming in milestone 5.
- **Vercel**: the hosting service that runs this Next.js app on the internet.

## What is already set up

- A Supabase project called `guardu`, with the database tables and RLS
  policies in `supabase/migrations/`.
- A demo estate, **Borrowdale Brooke Estate**, with 5 houses and 6 people
  (seeded by `supabase/seed.sql`). Everyone's password is `GuarduDemo#1`.

| Role     | Email                              | What you'll see       |
|----------|-------------------------------------|------------------------|
| Manager  | manager@borrowdalebrooke.test       | Manager home screen    |
| Guard    | guard1@borrowdalebrooke.test        | Guard home screen      |
| Guard    | guard2@borrowdalebrooke.test        | Guard home screen      |
| Resident | resident1@borrowdalebrooke.test     | Resident home screen   |
| Resident | resident2@borrowdalebrooke.test     | Resident home screen   |
| Resident | resident3@borrowdalebrooke.test     | Resident home screen   |

These are test accounts for development only, not real people.

## Running it on your own computer

You need [Node.js](https://nodejs.org) 20 or newer installed.

1. Clone the repo and install packages:

   ```bash
   git clone https://github.com/vtrxapp/guardu.git
   cd guardu
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the two values from your
   Supabase project (**Settings > Data API** for the URL, **Settings > API
   Keys** for the publishable key):

   ```bash
   cp .env.example .env.local
   ```

3. Start the app:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) and sign in with one
   of the demo accounts above.

## Setting up your own Supabase project (if you want a fresh one)

1. Go to [supabase.com](https://supabase.com), sign in, and click **New
   project**. Pick any name and region, and wait a minute or two for it to
   finish setting up.
2. Open the SQL editor (left sidebar) and run each file in
   `supabase/migrations/` in order (oldest first, by the numbers at the
   start of the filename).
3. Still in the SQL editor, run `supabase/seed.sql` to create the demo
   estate and test accounts.
4. Go to **Settings > Data API** and copy the **Project URL**.
5. Go to **Settings > API Keys** and copy the **publishable key** (it starts
   with `sb_publishable_`).
6. Put both values into `.env.local` as shown in `.env.example`.

## Running the tests

```bash
npm test
```

This runs `tests/rls.test.ts`, which proves that Row Level Security really
works: it signs in as a manager of one estate and checks they can never read
another estate's name, houses, or people, even when asking for them by their
exact ID.

## Project layout

```
src/app/            Pages (login, and one home page per role for now)
src/lib/supabase/    Supabase client setup (browser, server, session refresh)
src/lib/auth.ts       Helper that loads the signed-in person's role and estate
src/components/      Shared UI pieces
supabase/migrations/ Database schema, in the order it was built
supabase/seed.sql    Demo estate and test accounts
tests/               Automated tests
```

## Deploying

This app deploys to Vercel from the `vtrxapp/guardu` GitHub repo. Vercel is
configured with the same two environment variables as `.env.local` above.

## What's next

- **Milestone 2**: residents create a visitor pass, get a code and QR code,
  and send it on WhatsApp.
- **Milestone 3**: guards check a code at the gate, approve or deny entry.
- **Milestone 4**: the manager's dashboard (log, residents, guards, blocked
  list, CSV export).
- **Milestone 5**: install as a phone app, offline message, polish, deploy.
