// One stroke icon per parcel status (20px grid, 1.6 stroke), plus the status colour pair
// shared with StatusBadge so a status looks the same everywhere.
export const STATUS_TONE = {
  created: "bg-slate-100 text-slate-700",
  assigned_pickup: "bg-sky-100 text-sky-800",
  picked_up: "bg-sky-100 text-sky-800",
  at_hub: "bg-violet-100 text-violet-800",
  out_for_delivery: "bg-amber-100 text-amber-800",
  delivered: "bg-emerald-100 text-emerald-800",
  failed: "bg-orange-100 text-orange-800",
  returning: "bg-purple-100 text-purple-800",
  returned: "bg-yellow-100 text-yellow-800",
  cancelled: "bg-red-100 text-red-800",
};

// Solid brand colour per status (same in both themes), used for filled icon circles.
export const STATUS_HEX = {
  created: "#2563eb",
  assigned_pickup: "#0891b2",
  picked_up: "#0284c7",
  at_hub: "#7c3aed",
  out_for_delivery: "#d97706",
  delivered: "#059669",
  failed: "#ea580c",
  returning: "#9333ea",
  returned: "#ca8a04",
  cancelled: "#dc2626",
};

const PATHS = {
  created: (
    <>
      <path d="M3 6.5 10 3l7 3.5v7L10 17l-7-3.5z" />
      <path d="M3 6.5 10 10l7-3.5M10 10v7" />
    </>
  ),
  assigned_pickup: (
    <>
      <circle cx="10" cy="6.5" r="3" />
      <path d="M4 17c.8-3.3 3.2-5 6-5s5.2 1.7 6 5" />
    </>
  ),
  picked_up: <path d="M10 13V4M6.5 7.5 10 4l3.5 3.5M4 16.5h12" />,
  at_hub: <path d="M2.5 8 10 3.5 17.5 8v9h-15zM7 17v-5h6v5" />,
  out_for_delivery: (
    <>
      <path d="M2 5h10v8.5H2zM12 8h3.3l2.7 2.8v2.7h-6" />
      <circle cx="5.5" cy="15" r="1.6" />
      <circle cx="14.5" cy="15" r="1.6" />
    </>
  ),
  delivered: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="m6.6 10.2 2.3 2.3 4.6-4.9" />
    </>
  ),
  failed: <path d="M10 3 18 16.5H2zM10 8v3.8M10 14.2v.1" />,
  returning: <path d="M8 4.5 4 8.5l4 4M4 8.5h8a4 4 0 0 1 0 8h-2" />,
  returned: <path d="M3 10.5 10 4l7 6.5M5 9v8h10V9" />,
  // Delivery step after a failed attempt.
  not_delivered: <path d="M5.5 10h9" strokeWidth="2.2" />,
  cancelled: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="m7.5 7.5 5 5m0-5-5 5" />
    </>
  ),
};

export default function StatusIcon({ status, className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[status]}
    </svg>
  );
}
