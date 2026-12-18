import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { Parcel } from "@/lib/models";
import { requireUser } from "@/lib/session";
import { balances } from "@/lib/data";
import { FAIL_REASONS, gel, zoneName, poolFilter } from "@/lib/util";
import { claimDelivery, claimPickup, confirmPickup, dropAtHub, markFailed } from "@/app/actions/courier";
import SubmitButton from "@/components/SubmitButton";
import StatCard from "@/components/StatCard";
import DeliverButton from "./DeliverButton";

function groupPickups(parcels) {
  const groups = new Map();
  for (const p of parcels) {
    const key = `${p.sender}|${p.pickupAddress}`;
    if (!groups.has(key)) groups.set(key, { key, sender: String(p.sender), first: p, count: 0 });
    groups.get(key).count++;
  }
  return [...groups.values()];
}

// One labelled line of a parcel card; skipped when empty.
function Info({ label, children }) {
  if (!children) return null;
  return (
    <div className="grid grid-cols-[5.5rem_1fr] gap-2 py-1">
      <dt className="text-xs leading-6 text-slate-500">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

const mapUrl = (zone, address) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, ${zone}, Georgia`)}`;

function Section({ id, title, count, empty, children }) {
  return (
    <section id={id} className="scroll-mt-20 space-y-3">
      <h2 className="h2 mb-0 flex items-baseline gap-2">
        {title} <span className="num text-sm font-semibold text-slate-500">{count}</span>
      </h2>
      {count === 0 ? <p className="muted rounded-lg border border-dashed border-slate-300 p-4">{empty}</p> : <div className="grid gap-3 md:grid-cols-2">{children}</div>}
    </section>
  );
}

export default async function CourierPage() {
  const me = await requireUser(["courier"]);
  const [t, tf, locale] = await Promise.all([getTranslations("courier"), getTranslations("fail"), getLocale()]);
  await db();
  const zones = { $in: me.zones };
  const pop = ["pickupZone", "recipientZone"];
  const [pickupPool, myPickups, inHands, deliveryPool, myDeliveries, cashMap] = await Promise.all([
    Parcel.find({ status: "created", pickupZone: zones, ...poolFilter(me) }).populate(pop).lean(),
    Parcel.find({ status: "assigned_pickup", courier: me._id }).populate(pop).lean(),
    Parcel.countDocuments({ status: "picked_up", courier: me._id }),
    Parcel.find({ status: "at_hub", recipientZone: zones, ...poolFilter(me) }).populate(pop).sort({ updatedAt: 1 }).lean(),
    Parcel.find({ status: "out_for_delivery", courier: me._id }).populate(pop).lean(),
    balances("courier", me._id),
  ]);
  const cash = cashMap.get(String(me._id)) ?? 0;
  const pickupGroups = groupPickups(pickupPool);
  const myPickupGroups = groupPickups(myPickups);

  const PickupCard = ({ g, action, label }) => (
    <article className="card space-y-2.5 p-3.5 text-sm">
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-2.5">
        <span className="text-base font-semibold text-ink">{g.first.shopName || g.first.senderName}</span>
        <span className="num rounded-lg bg-sky-100 px-3 py-1 text-sm font-semibold whitespace-nowrap text-sky-800">{t("parcels", { n: g.count })}</span>
      </div>
      <dl className="divide-y divide-slate-100">
        <Info label={t("address")}>
          {zoneName(g.first.pickupZone, locale)}, {g.first.pickupAddress}
          <a href={mapUrl(zoneName(g.first.pickupZone, locale), g.first.pickupAddress)} target="_blank" rel="noreferrer" className="link ml-2 whitespace-nowrap text-xs">
            {t("map")} ↗
          </a>
        </Info>
        <Info label={t("contact")}>
          {g.first.senderName}
          <a href={`tel:+995${g.first.senderPhone}`} className="link num ml-2 whitespace-nowrap">
            {g.first.senderPhone}
          </a>
        </Info>
      </dl>
      <form action={action.bind(null, g.sender, g.first.pickupAddress)}>
        <SubmitButton className="btn min-h-12 w-full px-6 sm:w-auto">{label}</SubmitButton>
      </form>
    </article>
  );

  const tabs = [
    ["deliveries", t("tabDeliveries"), myDeliveries.length],
    ["pickups", t("tabPickups"), myPickupGroups.length],
    ["pool", t("tabPool"), pickupGroups.length + deliveryPool.length],
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-24 md:pb-0">
      <div className="flex items-center justify-between gap-4">
        <h1 className="h1 mb-0">{t("title")}</h1>
        <dl className="hidden md:block">
          <StatCard label={t("cash")} value={gel(cash)} icon="wallet" hex="#9333ea" className="py-3" />
        </dl>
      </div>
      {me.zones.length === 0 && <p className="card border-amber-300 bg-amber-50">{t("noZones")}</p>}

      <Section id="deliveries" title={t("myDeliveries")} count={myDeliveries.length} empty={t("emptyDeliveries")}>
        {myDeliveries.map((p) => (
          <article key={String(p._id)} className="card space-y-2.5 p-3.5 text-sm">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-2.5">
              <div>
                <span className="block text-xs text-slate-500">{t("code")}</span>
                <span className="font-mono text-base font-semibold text-ink">{p.trackingCode}</span>
              </div>
              <div className="num rounded-lg bg-emerald-100 px-2.5 py-1 text-right text-emerald-800">
                <span className="block text-xs">{t("toCollect")}</span>
                <b className="text-lg font-extrabold">{gel(p.collectAmount)}</b>
              </div>
            </div>
            <dl className="divide-y divide-slate-100">
              <Info label={t("recipient")}>
                <span className="font-semibold text-ink">{p.recipientName}</span>
                <a href={`tel:+995${p.recipientPhone}`} className="link num ml-2 whitespace-nowrap">
                  {p.recipientPhone}
                </a>
              </Info>
              <Info label={t("address")}>
                {zoneName(p.recipientZone, locale)}, {p.recipientAddress}
                <a href={mapUrl(zoneName(p.recipientZone, locale), p.recipientAddress)} target="_blank" rel="noreferrer" className="link ml-2 whitespace-nowrap text-xs">
                  {t("map")} ↗
                </a>
              </Info>
              <Info label={t("contents")}>{p.description}</Info>
              <Info label={t("sender")}>
                {p.shopName || p.senderName}
                {p.senderPhone && (
                  <a href={`tel:+995${p.senderPhone}`} className="link num ml-2 whitespace-nowrap">
                    {p.senderPhone}
                  </a>
                )}
              </Info>
            </dl>
            <DeliverButton id={String(p._id)} amount={gel(p.collectAmount)} recipient={p.recipientName} />
            <details className="rounded-lg border border-slate-200">
              <summary className="cursor-pointer px-3 py-2.5 text-sm font-medium text-red-700">{t("cannotDeliver")}</summary>
              <form action={markFailed.bind(null, String(p._id))} className="flex flex-wrap gap-2 border-t border-slate-200 p-3">
                <select name="reason" required defaultValue="" className="input w-auto flex-1" aria-label={t("failReason")}>
                  <option value="" disabled>
                    {t("failReason")}
                  </option>
                  {FAIL_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {tf(r)}
                    </option>
                  ))}
                </select>
                <input name="note" placeholder={t("note")} aria-label={t("note")} className="input flex-1" />
                <SubmitButton className="btn-bad">{t("failed")}</SubmitButton>
              </form>
            </details>
          </article>
        ))}
      </Section>

      <Section id="pickups" title={t("myPickups")} count={myPickupGroups.length} empty={t("emptyPickups")}>
        {myPickupGroups.map((g) => (
          <PickupCard key={g.key} g={g} action={confirmPickup} label={t("pickedUp")} />
        ))}
      </Section>

      {inHands > 0 && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-slate-200 bg-navy-50">
          <span className="font-medium">{t("inHands", { n: inHands })}</span>
          <form action={dropAtHub}>
            <SubmitButton className="btn min-h-12">{t("dropAtHub")}</SubmitButton>
          </form>
        </div>
      )}

      <div id="pool" className="scroll-mt-20 space-y-8">
        <Section title={t("pickupPool")} count={pickupGroups.length} empty={t("emptyPool")}>
          {pickupGroups.map((g) => (
            <PickupCard key={g.key} g={g} action={claimPickup} label={t("claim")} />
          ))}
        </Section>

        <Section title={t("deliveryPool")} count={deliveryPool.length} empty={t("emptyPool")}>
          {deliveryPool.map((p) => (
            <div key={String(p._id)} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div className="min-w-0 space-y-0.5">
                <div>
                  <span className="font-mono font-semibold text-ink">{p.trackingCode}</span>
                  <span className="num ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-800">
                    {t("toCollect")}: {gel(p.collectAmount)}
                  </span>
                </div>
                <div>
                  {zoneName(p.recipientZone, locale)}, {p.recipientAddress}
                </div>
                {p.description && <div className="muted">{p.description}</div>}
              </div>
              <form action={claimDelivery.bind(null, String(p._id))}>
                <SubmitButton className="btn min-h-12 px-6">{t("claim")}</SubmitButton>
              </form>
            </div>
          ))}
        </Section>
      </div>

      {/* Phone: thumb-reach bar with the three lists and cash on hand. */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-navy-800 bg-navy-950 text-white md:hidden" aria-label={t("title")}>
        <div className="mx-auto flex max-w-2xl items-stretch">
          {tabs.map(([id, label, n]) => (
            <a key={id} href={`#${id}`} className="flex min-h-14 flex-1 flex-col items-center justify-center text-xs text-navy-100 active:bg-navy-800">
              <span className="num text-base font-bold text-white">{n}</span>
              {label}
            </a>
          ))}
          <div className="flex min-h-14 flex-1 flex-col items-center justify-center border-l border-navy-800 text-xs text-navy-100">
            <span className="num text-base font-bold text-gold-400">{gel(cash)}</span>
            {t("cashShort")}
          </div>
        </div>
      </nav>
    </div>
  );
}
