# LCC_Redesign

Learning Connect Construction website: course booking without login, plus an admin panel.

## Stack

- Next.js 15 (App Router, TypeScript), Tailwind CSS
- Prisma + PostgreSQL (Neon or local)
- Stripe Checkout for card payments

## Run (PowerShell)

```powershell
cd C:\LCC_Redesign
pnpm install
pnpm db:push
pnpm db:seed
pnpm dev
```

- Website: http://localhost:3000
- Admin: http://localhost:3000/admin (login from ADMIN_EMAIL and ADMIN_PASSWORD in .env)

## Stripe

- Put the test secret key in STRIPE_SECRET_KEY.
- Webhook address: SITE_URL + /api/stripe/webhook, event checkout.session.completed. Put its signing secret in STRIPE_WEBHOOK_SECRET.
- With no Stripe key, bookings are saved as Unpaid so the flow can still be tested.

## Where things are

- Public pages: src/app/(site)
- Booking form: src/components/BookingForm.tsx
- Booking logic: src/lib/actions/booking.ts
- Admin pages: src/app/admin/(panel)
- Admin logic: src/lib/actions/admin.ts
- Database models: prisma/schema.prisma
