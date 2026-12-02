"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ban, LayoutDashboard, ScrollText, Shield, Users } from "lucide-react";

const LINKS = [
  { href: "/manager", label: "Dashboard", icon: LayoutDashboard },
  { href: "/manager/log", label: "Log", icon: ScrollText },
  { href: "/manager/residents", label: "Residents", icon: Users },
  { href: "/manager/guards", label: "Guards", icon: Shield },
  { href: "/manager/blocked", label: "Blocked", icon: Ban },
];

export function ManagerNav() {
  const pathname = usePathname();

  return (
    <nav className="-mx-6 flex gap-2 overflow-x-auto border-b border-navy/10 px-6 pb-3">
      {LINKS.map((link) => {
        const active = link.href === "/manager" ? pathname === "/manager" : pathname.startsWith(link.href);
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${
              active ? "bg-navy text-white" : "bg-white text-navy"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
