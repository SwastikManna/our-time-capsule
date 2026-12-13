# Our Time Capsule

A private memory space for couples and small groups. Create a capsule, invite your people with a code, and fill it with a shared timeline, photo gallery and mood-themed customization.

## Features

- Email sign-up and sign-in
- Couple capsules (2 members) and group capsules (any size), joined with an invite code
- Per-capsule timeline, gallery, add/edit memories, settings and theme customization
- Account area: profile, activity feed and account settings

## Tech stack

- React 18, TypeScript, Vite
- Tailwind CSS and shadcn/ui (Radix)
- React Router, TanStack Query, Framer Motion
- Supabase (auth and database), schema in `supabase/migrations`
- Vitest and Playwright for tests

## Getting started

```sh
npm install
cp .env.example .env   # then fill in your Supabase values
npm run dev
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests once |

## Project layout

```
src/pages         Route pages (account area and in-capsule pages)
src/components    Shared UI and layout components
src/hooks         Auth and mood providers
src/integrations  Supabase client and generated types
supabase          Config and database migrations
```
