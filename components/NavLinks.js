"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks({ links, className, linkClassName }) {
  const path = usePathname();
  return (
    <nav className={className}>
      {links.map(({ href, label }) => {
        const active = path === href;
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={linkClassName}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
