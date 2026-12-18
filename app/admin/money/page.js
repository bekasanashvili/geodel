import SubmitButton from "@/components/SubmitButton";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { Transaction, User } from "@/lib/models";
import { balances } from "@/lib/data";
import { fmtDate, gel } from "@/lib/util";
import { recordTransaction } from "@/app/actions/admin";

function BalanceTable({ title, rows, type, t }) {
  return (
    <div className="card overflow-x-auto">
      <h2 className="h2">{title}</h2>
      {rows.length === 0 ? (
        <p className="muted">{t("nothing")}</p>
      ) : (
        <table className="tbl">
          <tbody>
            {rows.map(({ user, balance }) => (
              <tr key={String(user._id)}>
                <td>
                  <b>{user.companyName || user.shopName || `${user.firstName} ${user.lastName}`}</b>
                  <div className="muted">{user.phone}</div>
                </td>
                <td className={`font-semibold whitespace-nowrap ${balance < 0 ? "text-red-700" : ""}`}>{gel(balance)}</td>
                <td>
                  <form action={recordTransaction.bind(null, type, String(user._id))} className="flex gap-1">
                    <input name="amount" required inputMode="decimal" placeholder="0.00" defaultValue={balance > 0 ? (balance / 100).toFixed(2) : ""} className="input-sm w-20" />
                    <input name="note" placeholder={t("note")} className="input-sm w-32" />
                    <SubmitButton className="btn-sm">{type === "payout" ? t("recordPayout") : t("recordHandover")}</SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

async function rows(kind) {
  const map = await balances(kind);
  const users = await User.find({ _id: { $in: [...map.keys()] } }).lean();
  return users.map((user) => ({ user, balance: map.get(String(user._id)) })).filter((r) => r.balance !== 0).sort((a, b) => b.balance - a.balance);
}

export default async function Money() {
  const [t, locale] = await Promise.all([getTranslations("admin"), getLocale()]);
  await db();
  const [senders, couriers, recent] = await Promise.all([
    rows("sender"),
    rows("courier"),
    Transaction.find().sort({ createdAt: -1 }).limit(30).populate("user").lean(),
  ]);
  return (
    <div className="space-y-6">
      <h1 className="h1">{t("moneyTitle")}</h1>
      <BalanceTable title={t("courierCash")} rows={couriers} type="handover" t={t} />
      <BalanceTable title={t("senderBalances")} rows={senders} type="payout" t={t} />
      <div className="card">
        <h2 className="h2">{t("recent")}</h2>
        <ul className="space-y-1 text-sm">
          {recent.map((r) => (
            <li key={String(r._id)}>
              {fmtDate(r.createdAt, locale)} · {t(r.type)} · {r.user?.firstName} {r.user?.lastName} · <b>{gel(r.amount)}</b> {r.note && <span className="muted">({r.note})</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
