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
<h2>Dein Login</h2>
<p>Dein Code: <strong>{{ .Token }}</strong></p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/inbox">Hier tippen zum Einloggen</a></p>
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

## Later: database migrations

From step 3 on, tables live in `supabase/migrations/`. A GitHub Action will apply them
on every push to `main`. You add two GitHub secrets once (Repo → Settings → Secrets
and variables → Actions): `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD`.
Details follow with step 3.
