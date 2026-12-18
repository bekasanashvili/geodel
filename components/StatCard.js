import StatusIcon from "@/components/StatusIcon";

const EXTRA = {
  cash: (
    <>
      <rect x="2.5" y="5.5" width="15" height="9" rx="1.5" />
      <circle cx="10" cy="10" r="2" />
    </>
  ),
  wallet: (
    <>
      <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H15v10H4.5A1.5 1.5 0 0 1 3 13.5z" />
      <path d="M12.5 10h2.5" />
    </>
  ),
};

// Number card with a coloured icon circle. icon: a status name, or "cash" / "wallet".
export default function StatCard({ label, value, icon, hex, className = "" }) {
  return (
    <div className={`card flex items-center gap-4 ${className}`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white" style={{ background: hex, boxShadow: `0 0 0 5px ${hex}26` }}>
        {EXTRA[icon] ? (
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {EXTRA[icon]}
          </svg>
        ) : (
          <StatusIcon status={icon} />
        )}
      </span>
      <div className="min-w-0">
        <dt className="text-sm text-slate-600">{label}</dt>
        <dd className="num text-2xl font-extrabold whitespace-nowrap text-ink">{value}</dd>
      </div>
    </div>
  );
}
