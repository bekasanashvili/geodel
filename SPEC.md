# Geodel — MVP Spec

Direct logistics platform for Georgia. Next.js (App Router, JS) full-stack, MongoDB (Mongoose), deployed on Vercel.

## Stack
- Next.js App Router, JavaScript, Tailwind CSS
- Auth.js (NextAuth) credentials provider: **phone + password**
- Mongoose; local MongoDB in dev, Atlas for Vercel (`MONGODB_URI`)
- next-intl: **Georgian (default) + English**
- CSV/Excel import: `xlsx` (SheetJS) parsing on the server
- Branding: "Geodel" placeholder, neutral design

## Roles
| Role | Signup | Can do |
|---|---|---|
| Individual / shop (`individual`) | Self-register, active at once | Create parcels (form or CSV/Excel import), track, see balance; admin may set a contract tariff |
| Delivery company (`partner`) | Self-register with company name + **required ID code** (9 or 11 digits), **admin approval** | Add and block its own couriers, set their zones, see their parcels and cash on hand |
| Courier | Created by admin or by a delivery company | See zone pool, claim parcels, update statuses, cash on hand |
| Admin | Seeded | Everything: approve delivery companies, couriers, zones, tariffs, reassign, payouts, cash handovers |

## Sender profile
- First name, last name, phone, default pickup address + zone
- Shop name + platform (Facebook / Instagram / website / other) — prefilled on every parcel, editable per parcel
- Contract tariff (optional, set by admin)

## Parcel
Fields:
- `trackingCode` (10 random digits, e.g. `5660926881`, unique)
- Sender ref, sender name/surname/phone, pickup address + pickup zone, shop name + platform
- Recipient: name, phone, zone (city / Tbilisi district from list), address
- Description / note
- `codAmount` — item price to collect from recipient (0 = already paid)
- `feePayer` — `sender` | `recipient`
- `fee` — resolved from tariff at creation (Tbilisi or Region, by recipient zone)
- Computed: `collectAmount`, `payoutAmount` (see Money)
- `status`, `courierId` (current), `history[]` `{status, at, by, note}`
- `failReason`, `attempts`

## Statuses
```
created → assigned_pickup → picked_up → at_hub → out_for_delivery → delivered
                                            ↑            │
                                            └─ failed ───┘ (reason; admin: retry → at_hub, or return)
failed → returning → returned
created / assigned_pickup → cancelled (by sender or admin)
```
- Pickup courier: claims parcel (`assigned_pickup`), marks `picked_up`, drops at hub (`at_hub`).
- Delivery courier: claims from hub pool in their zone (`out_for_delivery`), marks `delivered` or `failed` + reason.
- Proof of delivery: tap only; timestamp + courier recorded.
- Fail reasons: no answer, refused, wrong address, rescheduled by recipient, other (+ note).

## Assignment
- Zones: admin-managed list — Tbilisi districts (Saburtalo, Vake, Gldani, …) + regional cities. Each zone flagged `tbilisi` or `region`.
- Courier is linked to one or more zones.
- Courier sees an **open pool** of parcels in their zones: pickup pool (by pickup zone, status `created`) and delivery pool (by recipient zone, status `at_hub`). Courier claims.
- Admin can reassign or unassign any parcel.

## Sender pickups
- Sender creates parcels during the day (form or CSV/Excel upload).
- No separate pickup request: the courier pool groups all `created` parcels of one sender at one pickup address into one pickup.
- Courier claims the whole group; "Picked up" marks all its parcels `picked_up`. Parcels added after the claim form a new group.

## Money
All amounts stored as integer **tetri** (1 GEL = 100).

Tariffs:
- Default pair `{tbilisi, region}` — admin editable; used by senders without a contract.
- Sender contract pair `{tbilisi, region}` — set by admin on the Senders page.
- Fee picked by recipient zone type.

Per parcel:
```
collectAmount = codAmount + (feePayer == recipient ? fee : 0)   // cash courier takes
payoutAmount  = codAmount - (feePayer == sender    ? fee : 0)   // owed to sender (may be negative)
```
Example: item 50 GEL, Tbilisi 6 GEL.
- Fee deducted from sender: collect 50, payout 44.
- Fee paid by recipient: collect 56, payout 50.
- Prepaid item, sender pays fee: collect 0, payout −6 (sender owes).

Ledgers:
- **Sender balance** = Σ payoutAmount of delivered parcels − payouts done. Admin records manual bank transfers (amount, date, note).
- **Courier cash on hand** = Σ collectAmount of parcels they delivered − handovers. Admin records handovers.

## Pages
Public: `/` landing + tracking input, `/track/[code]` timeline (statuses + timestamps only, no personal data), `/login`, `/register` (individual / shop | delivery company).

Sender: dashboard (counts by status, balance), parcels list + filters, new parcel form, CSV/Excel import (template download, row validation report), payouts history, profile.

Courier (mobile-first): today — my pickups, my deliveries, pool to claim; parcel card with call/address/amount to collect; status buttons; cash on hand.

Admin: sender contract tariffs, delivery companies to approve, couriers (create, zones), zones, default tariffs, all parcels (filter, reassign, fail decisions), sender balances + record payout, courier cash + record handover.

## Out of MVP
SMS / email notifications, photo proof, online payment, automatic bank payouts, map zones, weight-based pricing, reports/exports.
