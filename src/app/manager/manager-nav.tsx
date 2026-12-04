"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Ban, CalendarDays, LayoutDashboard, ScrollText, Shield, Users, type LucideIcon } from "lucide-react";
import { ThreeDotLoader } from "@/components/three-dot-loader";

const LINKS = [
  { href: "/manager", label: "Dashboard", icon: LayoutDashboard },
  { href: "/manager/log", label: "Log", icon: ScrollText },
  { href: "/manager/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/manager/residents", label: "Residents", icon: Users },
  { href: "/manager/guards", label: "Guards", icon: Shield },
  { href: "/manager/blocked", label: "Blocked", icon: Ban },
];

// Swaps to the three-dot loader while this link's navigation is pending, so
// tapping a tab always shows something changed right away instead of
// appearing to do nothing until the next page is ready.
function NavIcon({ icon: Icon }: { icon: LucideIcon }) {
  const { pending } = useLinkStatus();
  return pending ? <ThreeDotLoader size="sm" /> : <Icon className="h-4 w-4" aria-hidden="true" />;
}

export function ManagerNav() {
  const pathname = usePathname();

  return (
    <nav className="no-scrollbar -mx-6 flex gap-2 overflow-x-auto px-6 pb-3">
      {LINKS.map((link) => {
        const active = link.href === "/manager" ? pathname === "/manager" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-transform duration-100 active:scale-95 ${
              active ? "bg-navy text-white" : "bg-white text-navy"
            }`}
          >
            <NavIcon icon={link.icon} />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
