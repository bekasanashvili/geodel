"use client";

// Toggles light <-> dark. With no saved choice the page follows the device (script in layout.js);
// the icon is picked by CSS from the html.dark class, so it is right before and after hydration.
// The cookie lets the server render the same theme next load.
export default function ThemeSwitch({ labels }) {
  const toggle = () => {
    const dark = !document.documentElement.classList.contains("dark");
    document.cookie = `theme=${dark ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  };
  return (
    <button
      type="button"
      onClick={toggle}
      className="flex h-8 w-8 items-center justify-center rounded-md border border-navy-700 text-navy-100 hover:border-gold-400 hover:text-gold-300"
      aria-label={`${labels.theme}: ${labels.light} / ${labels.dark}`}
      title={`${labels.light} / ${labels.dark}`}
    >
      <svg viewBox="0 0 20 20" className="h-4 w-4 dark:hidden" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <circle cx="10" cy="10" r="3.5" />
        <path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4" strokeLinecap="round" />
      </svg>
      <svg viewBox="0 0 20 20" className="hidden h-4 w-4 dark:block" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d="M15.5 12.5A6.5 6.5 0 0 1 7.5 4.5a6.5 6.5 0 1 0 8 8Z" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
