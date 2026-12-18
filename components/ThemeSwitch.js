"use client";

import { useState } from "react";

const NEXT = { system: "light", light: "dark", dark: "system" };

// Cycles system -> light -> dark. Applies the class at once; the cookie lets the server render the same theme next load.
export default function ThemeSwitch({ initial, labels }) {
  const [theme, setTheme] = useState(initial);
  const next = NEXT[theme] ?? "light";
  const choose = () => {
    document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax`;
    const dark = next === "dark" || (next === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
    setTheme(next);
  };
  return (
    <button
      type="button"
      onClick={choose}
      className="flex h-8 w-8 items-center justify-center rounded-md border border-navy-700 text-navy-100 hover:border-gold-400 hover:text-gold-300"
      aria-label={`${labels.theme}: ${labels[theme]}. ${labels.next.replace("{next}", labels[next])}`}
      title={labels[theme]}
    >
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        {theme === "light" && (
          <>
            <circle cx="10" cy="10" r="3.5" />
            <path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4" strokeLinecap="round" />
          </>
        )}
        {theme === "dark" && <path d="M15.5 12.5A6.5 6.5 0 0 1 7.5 4.5a6.5 6.5 0 1 0 8 8Z" strokeLinejoin="round" />}
        {theme === "system" && (
          <>
            <rect x="2.5" y="3.5" width="15" height="10" rx="1.5" />
            <path d="M7 17h6M10 13.5V17" strokeLinecap="round" />
          </>
        )}
      </svg>
    </button>
  );
}
