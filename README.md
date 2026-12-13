# Our Time Capsule

A private memory-keeping app for couples and groups. Create a capsule, invite people with a code, and fill a shared timeline and gallery with memories and photos.

**Stack:** React, TypeScript, Vite, Tailwind, shadcn/ui, TanStack Query, Supabase (auth, Postgres, storage), deployed on Vercel.

## Local development

```sh
npm install
cp .env.example .env.local   # then fill in your Supabase URL and publishable key
npm run dev
```

Useful scripts: `npm run build`, `npm run lint`, `npm run test`.

The project uses **npm** (`package-lock.json`). That is also what Vercel builds with.

## Database

The schema lives in `supabase/migrations/`, applied in filename order. Row-level security is enabled on every table.

- `capsules`, `capsule_members`, `events`, `event_images`, `profiles` hold the app data.
- `join_capsule_by_code` is the only way to join a capsule. It is rate limited per user.
- Only a capsule's creator can claim its first owner membership.

### Storage

| Bucket | Visibility | Contents |
| --- | --- | --- |
| `memory-photos` | **Private** | Memory photos at `{eventId}/{file}`. Only members of the event's capsule can read or write them. The app shows them through short-lived signed URLs. |
| `event-images` | Public | Avatars at `profile-images/{userId}/...` and capsule page backgrounds at `capsule-page-bg/{capsuleId}/...`. Writes are limited to the owning user or capsule owner. |

## Deployment

Pushes to `main` deploy to Vercel. `vercel.json` rewrites every route to `index.html` so deep links and page refreshes work with client-side routing.

In Supabase, under Authentication, URL Configuration, set the **Site URL** to the production domain and add it (and any preview domains) to **Redirect URLs**, so confirmation emails link to the right place.
