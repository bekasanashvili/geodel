"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// <details> menu that closes itself after client-side navigation.
export default function MobileMenu({ label, className = "lg:hidden", children }) {
  const ref = useRef(null);
  const path = usePathname();
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [path]);
  return (
    <details ref={ref} className={`relative ${className}`}>
      <summary className="flex min-h-9 cursor-pointer list-none items-center rounded-md border border-navy-700 px-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        {label}
      </summary>
      <div className="absolute right-0 mt-2 w-64 space-y-1 rounded-xl border border-navy-800 bg-navy-950 p-2 shadow-xl shadow-navy-950/40">{children}</div>
    </details>
  );
}
