# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Senders (primary, equal weight):** small online shops selling through Facebook, Instagram or a website (individual accounts), and companies sending many parcels a day (company accounts, admin-approved). Their job: hand off parcels, often cash-on-delivery, track them, and get their money back.
- **Couriers:** created by admin; work on a phone in the field. Claim parcels from their zone pool, update statuses, carry cash.
- **Admin:** runs operations: approves companies, manages couriers, zones and tariffs, reassigns parcels, records payouts and cash handovers.
- **Recipients:** track a parcel by code on the public tracking page (no login).

## Product Purpose
Direct logistics platform for Georgia: senders create parcels, couriers pick them up and deliver them, and the platform keeps an exact ledger of cash collected and money owed. Success means senders trust the balance and get paid fast.

## Positioning
Fast cash payouts: senders see their cash-on-delivery balance clearly (what was collected, what is owed, what was paid out) and get paid quickly.

## Operating Context
- Senders create parcels one by one or by CSV/Excel import; companies group the day's parcels into one pickup request.
- Couriers use the app mobile-first, outdoors, while calling recipients and collecting cash.
- Admin records manual bank transfers to senders and cash handovers from couriers.
- Coverage: Tbilisi districts plus regional cities; fee depends on whether the recipient zone is Tbilisi or region.

## Capabilities and Constraints
- Languages: Georgian (default) and English (next-intl). Every UI string must work in both.
- Auth: phone + password.
- Money stored as integer tetri (1 GEL = 100). `collectAmount` and `payoutAmount` are computed per parcel; payout may be negative (sender owes).
- Statuses: created, assigned_pickup, picked_up, at_hub, out_for_delivery, delivered, failed, returning, returned, cancelled.
- Public tracking shows statuses and timestamps only, never personal data.
- Out of MVP: SMS/email notifications, photo proof, online payment, automatic bank payouts, map zones, weight-based pricing, reports/exports.
- Full spec: `SPEC.md`.

## Brand Commitments
"Geodel" is a placeholder name. No logo, colors or brand assets are fixed yet.

## Evidence on Hand
None yet: no testimonials, customer logos, delivery stats or press. Do not invent any.

## Product Principles
1. Money is always legible: every amount shows where it came from and who owes whom.
2. Couriers act in one tap, on a phone, outdoors.
3. Georgian first; English is a full equal, not an afterthought.
4. Public pages never expose personal data.
