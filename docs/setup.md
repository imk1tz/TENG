# Setup: Vercel + Supabase

Everything here can be done from a phone browser. No terminal needed.

## 1. Deploy on Vercel

1. Open **vercel.com** and sign in with GitHub.
2. **Add New → Project** → import `imk1tz/TENG`. Keep the defaults (Framework: Next.js) → **Deploy**.
   The first deploy builds, but the app shows an error until Supabase is connected (step 2).

## 2. Connect Supabase (Vercel creates the project)

1. In the Vercel project: **Storage → Create Database → Supabase**.
2. Region: **Frankfurt (eu-central-1)**. Confirm and **Connect** it to the project (all environments).
3. Vercel now sets `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
   `SUPABASE_SERVICE_ROLE_KEY` automatically. You never copy a key by hand.
4. **Deployments → latest → ⋯ → Redeploy**, so the new variables take effect.

## 3. Configure login in Supabase

Open the Supabase dashboard (Vercel: Storage → your database → **Open in Supabase**).

**Authentication → URL Configuration**
- **Site URL:** your production URL, e.g. `https://teng.vercel.app`
- **Redirect URLs:** add
  - `https://teng.vercel.app/**`
  - `https://*-<your-vercel-team>.vercel.app/**` (preview deployments)
  - `http://localhost:3000/**` (only if you ever run it locally)

**Authentication → Email Templates → Magic Link**: replace the body with:

```html
<h2>Your login</h2>
<p>Your code: <strong>{{ .Token }}</strong></p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/inbox">Tap here to log in</a></p>
```

Why the code: an app added to the iPhone home screen does not share its login with
Safari. A link from the Mail app opens in Safari, so inside the home-screen app you
type the code instead. The link still works for logging in on Safari or a computer.

## 4. First login, then lock the door

1. Open the app, enter your email, use the code from the mail.
2. Supabase: **Authentication → Sign In / Providers → Email** → turn off
   **Allow new users to sign up**. Now nobody else can create an account.

## 5. Add to home screen (iPhone)

Safari → open the app → Share → **Add to Home Screen**. Log in once inside the
home-screen app (with the code). Push notifications (step 8) only work from there.

## 6. Create the database tables (once, then automatic)

The app's tables live in `supabase/migrations/`. A GitHub Action applies them to your
Supabase database whenever a new one lands on `main`. It needs one secret.

1. **Get a database password.** Supabase → **Project Settings → Database** →
   **Reset database password** → generate one and copy it. (Vercel created the
   project, so you never saw the original.)
2. **Get the connection string.** Supabase → **Connect** (top of the page) →
   **Connection string** → choose **Session pooler** → copy the URI. It looks like
   `postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@aws-0-eu-central-1.pooler.supabase.com:5432/postgres`.
   Replace `[YOUR-PASSWORD]` with the password from step 1.
   Use the Session pooler: the direct connection doesn't work from GitHub.
3. **Save it on GitHub.** Repo → **Settings → Secrets and variables → Actions →
   New repository secret**. Name: `SUPABASE_DB_URL`, value: the full URI.
4. **Run it.** Repo → **Actions → Apply database migrations → Run workflow**.
   A green check means the tables exist. From now on it runs by itself.

Never paste the password or connection string into a chat or a file in the repo.
