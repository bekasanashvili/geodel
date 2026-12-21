// The "how it works" cycle as four colored line icons ("Jewel": indigo order, magenta pickup,
// teal delivery, yellow payout) on a 12s loop (3s per step): each icon lights up
// in turn while a dot travels the line to it; the caption below changes with the step.
// CSS: .cs-* in globals.css. The SVG is decorative; the caption list carries the text.
const ICONS = [
  // order form
  "M7 3h7l4 4v14H7z M14 3v4h4 M9.5 12h5 M9.5 15.5h3",
  // courier van
  "M2.5 7h11v9h-11z M13.5 10h4l3 3v3h-7 M5 18.5a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0 M15 18.5a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0",
  // customer's door
  "M4 11l8-7 8 7 M6 9.5V20h12V9.5 M10 20v-5h4v5",
  // payout to balance
  "M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4z M4 7l11-3v3 M15.5 13.5h2",
];
const X = [50, 150, 250, 350];

export default function CourierScene({ steps }) {
  return (
    <div className="cs-scene">
      <svg viewBox="0 0 400 130" aria-hidden className="block w-full">
        <defs>
          <linearGradient id="cs-grad" gradientUnits="userSpaceOnUse" x1="50" y1="0" x2="350" y2="0">
            <stop offset="0" stopColor="var(--c1)" />
            <stop offset="0.33" stopColor="var(--c2)" />
            <stop offset="0.67" stopColor="var(--c3)" />
            <stop offset="1" stopColor="var(--c4)" />
          </linearGradient>
        </defs>
        <line x1="50" y1="65" x2="350" y2="65" className="cs-track" strokeWidth="1.5" strokeDasharray="4 6" />
        <line x1="50" y1="65" x2="350" y2="65" className="cs-fill" stroke="url(#cs-grad)" strokeWidth="2.5" strokeDasharray="300" />
        {X.map((x, i) => (
          <g key={x} className="cs-icon" style={{ "--i": i, "--c": `var(--c${i + 1})` }}>
            <circle cx={x} cy="65" r="28" className="cs-ring" strokeWidth="1.5" />
            <g transform={`translate(${x - 18} 47) scale(1.5)`}>
              <path d={ICONS[i]} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <text x={x} y="118" textAnchor="middle" fontSize="13" fontWeight="600" fill="currentColor" className="num">
              {i + 1}
            </text>
          </g>
        ))}
        <circle cx="50" cy="65" r="4.5" className="cs-dot" />
      </svg>

      {/* caption for the step on screen; all four stay in the list for screen readers */}
      <ol className="cs-caps relative mt-3 min-h-[1.75rem]">
        {steps.map(({ title }, i) => (
          <li key={title} className="cs-cap absolute inset-x-0 top-0" style={{ "--i": i }}>
            <h3 className="font-semibold" style={{ color: `var(--c${i + 1})` }}>{title}</h3>
          </li>
        ))}
      </ol>
      <div aria-hidden className="mt-3 flex gap-1.5">
        {steps.map((s, i) => (
          <span key={s.title} className="cs-bar-track h-1 flex-1 overflow-hidden rounded-full" style={{ "--c": `var(--c${i + 1})` }}>
            <span className="cs-bar block h-full w-full origin-left rounded-full" style={{ "--i": i }} />
          </span>
        ))}
      </div>
    </div>
  );
}
