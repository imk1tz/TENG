# Life Assistant

Personal life-assistant PWA (finance first; mail, calendar, routines later).
The binding project description is [`CLAUDE.md`](CLAUDE.md).

- Setup (Vercel + Supabase, phone-friendly): [`docs/setup.md`](docs/setup.md)
- Stack: Next.js (App Router), TypeScript, Tailwind + shadcn/ui, Supabase, Vercel

```bash
pnpm install
cp .env.example .env.local   # fill in Supabase values
pnpm dev
pnpm test        # Vitest
pnpm test:e2e    # Playwright (builds and starts the app)
pnpm lint
pnpm typecheck
```
