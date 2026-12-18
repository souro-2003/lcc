# LCC_Redesign

Learning Connect Construction website: course booking without login, plus an admin panel.

## Stack

- apps/api: NestJS 11 API, Prisma, PostgreSQL on Neon, Stripe Checkout
- apps/web: Next.js 15 (App Router, TypeScript), Tailwind CSS
- pnpm workspace

## Why it is fast

- Public pages (home, courses, booking page, policies) are served from the Next.js cache.
- The cache refreshes the moment the admin saves a change, and every minute as a safety net.
- The course type filter runs in the browser with no extra request.
- The font is hosted with the site, no call to Google.
- The API connects to Neon at start, so the first visitor does not wait.

## Run (PowerShell)

```powershell
cd C:\LCC_Redesign
pnpm install
pnpm db:push
pnpm db:seed
pnpm dev
```

- Website: http://localhost:3000
- Admin: http://localhost:3000/admin (login from ADMIN_EMAIL and ADMIN_PASSWORD in apps\api\.env)
- API: http://localhost:4000

## Fast mode (use this when you are not changing code)

```powershell
cd C:\LCC_Redesign
pnpm fast
```

- Builds once, then every page opens quickly. `pnpm dev` is slower because it rebuilds pages as code changes.

## Settings files

- apps\api\.env: DATABASE_URL (use the Neon pooled connection string), admin login, Stripe keys
- apps\web\.env.local: API_URL

## Stripe

- Put the test secret key in STRIPE_SECRET_KEY (apps\api\.env).
- Webhook address: API address + /stripe/webhook, event checkout.session.completed. Put its signing secret in STRIPE_WEBHOOK_SECRET.
- With no Stripe key, bookings are saved as Unpaid so the flow can still be tested.

## Where things are

- API routes: apps\api\src (public, bookings, admin, auth)
- Database models: apps\api\prisma\schema.prisma
- Public pages: apps\web\src\app\(site)
- Booking form: apps\web\src\components\BookingForm.tsx
- Admin pages: apps\web\src\app\admin\(panel)
- API helper used by all pages: apps\web\src\lib\api.ts
