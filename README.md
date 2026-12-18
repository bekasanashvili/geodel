# Geodel

Parcel delivery platform for Georgia. See [SPEC.md](SPEC.md) for the MVP scope.

Next.js 16 (App Router, JS) · MongoDB (Mongoose) · Auth.js (phone + password) · next-intl (ka / en) · Tailwind.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill AUTH_SECRET and ADMIN_PASSWORD
npm run db                   # local MongoDB on :27017, data in .data/ (keep running)
npm run seed                 # zones, default tariff, first admin
npm run dev
```

`npm run mock` fills the local DB with mock senders, couriers, parcels in every status and payouts (`npm run mock -- --reset` removes them). Mock logins: phones `555000001`–`555000017`, password `MOCK_PASSWORD` in `.env.local`. Demo login on a deployed site needs `DEMO_LOGIN=1` and `DEMO_LOGIN_PUBLIC=1` (anyone with the link can enter mock accounts and admin). To load the same data into a hosted demo database: `MONGODB_URI=<atlas uri> MOCK_PASSWORD=<pw> node scripts/mock.mjs --allow-remote`.

`npm test` runs the money / phone / tracking-code unit tests.

## Roles

- **Individual / shop**: sign up at `/register`, active at once.
- **Delivery company**: sign up at `/register` with a company ID code; waits for admin approval, then adds its own couriers at `/partner`.
- **Courier**: created by the admin at `/admin/couriers`, linked to zones.
- **Admin**: created by `npm run seed` from `ADMIN_PHONE` / `ADMIN_PASSWORD`.

## Deploy to Vercel

1. Create a MongoDB Atlas cluster (or use the Vercel MongoDB Atlas integration).
2. Set `MONGODB_URI`, `AUTH_SECRET` in the Vercel project env vars.
3. Run the seed once against Atlas: `MONGODB_URI=... ADMIN_PHONE=... ADMIN_PASSWORD=... node scripts/seed.mjs`.

## Layout

- `lib/util.js`: pure money / phone / status helpers (tested in `lib/util.test.mjs`)
- `lib/models.js`: Mongoose models; all money in tetri
- `lib/parcels.js`: parcel validation + fee calculation, shared by the form and the import
- `app/actions/*`: server actions per role; each checks the role first
- `app/{dashboard,courier,admin}`: role pages; `app/track/[code]`: public tracking

## Read-only demo without a database

Set `DATA_SOURCE=json` (no `MONGODB_URI` needed): all reads come from `data/demo.json`, saves are accepted but dropped, and a banner says so. Refresh the file from the local mock data with `npm run mock && npm run export-demo`. Every exported account uses `MOCK_PASSWORD`.
