# Geodel

Parcel delivery platform for Georgia. See [SPEC.md](SPEC.md) for the MVP scope.

Next.js 16 (App Router, JS) · MongoDB (Mongoose) · Auth.js (phone + password) · next-intl (ka / en) · Tailwind.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill MONGODB_URI (Atlas), AUTH_SECRET and ADMIN_PASSWORD
npm run seed                 # zones, default tariff, first admin (safe to re-run)
npm run dev
```

`npm test` runs the money / phone / tracking-code unit tests.

## Roles

- **Individual / shop**: sign up at `/register`, active at once.
- **Delivery company**: sign up at `/register` with a company ID code; waits for admin approval, then adds its own couriers at `/partner`.
- **Courier**: created by the admin at `/admin/couriers`, linked to zones.
- **Admin**: created by `npm run seed` from `ADMIN_PHONE` / `ADMIN_PASSWORD`.

## Deploy to Vercel

1. In Atlas, allow network access from `0.0.0.0/0` (Vercel has no fixed IP).
2. Set `MONGODB_URI` and `AUTH_SECRET` in the Vercel project env vars.
3. Run `npm run seed` once with `.env.local` pointing at the same Atlas database.

## Layout

- `lib/util.js`: pure money / phone / status helpers (tested in `lib/util.test.mjs`)
- `lib/models.js`: Mongoose models; all money in tetri
- `lib/parcels.js`: parcel validation + fee calculation, shared by the form and the import
- `app/actions/*`: server actions per role; each checks the role first
- `app/{dashboard,courier,admin}`: role pages; `app/track/[code]`: public tracking

