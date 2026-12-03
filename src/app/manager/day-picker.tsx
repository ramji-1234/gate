"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

export type DayOption = { dateIso: string; label: string };

// Lets the manager jump the dashboard's stats and visit list to any day
// in the last week, instead of always showing today's.
export function DayPicker({ options, selectedDay }: { options: DayOption[]; selectedDay: string }) {
  const router = useRouter();

  return (
    <div className="relative">
      <select
        value={selectedDay}
        onChange={(e) => router.push(`/manager?day=${e.target.value}`)}
        className="h-9 appearance-none rounded-full border border-navy/15 bg-white py-1 pl-3 pr-9 text-sm font-semibold text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
      >
        {options.map((o) => (
          <option key={o.dateIso} value={o.dateIso}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy/50"
        aria-hidden="true"
      />
    </div>
  );
}
