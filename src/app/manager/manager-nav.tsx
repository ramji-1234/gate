"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/manager", label: "Dashboard" },
  { href: "/manager/log", label: "Log" },
  { href: "/manager/residents", label: "Residents" },
  { href: "/manager/guards", label: "Guards" },
  { href: "/manager/blocked", label: "Blocked" },
];

export function ManagerNav() {
  const pathname = usePathname();

  return (
    <nav className="-mx-6 flex gap-2 overflow-x-auto border-b border-navy/10 px-6 pb-3">
      {LINKS.map((link) => {
        const active = link.href === "/manager" ? pathname === "/manager" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${
              active ? "bg-navy text-white" : "bg-white text-navy"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
