"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { GuardRow } from "./guard-row";

type Guard = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
};

export function GuardsList({
  guards,
  onDutySince,
}: {
  guards: Guard[];
  onDutySince: Record<string, string>;
}) {
  const [query, setQuery] = useState("");
  const trimmedQuery = query.trim().toLowerCase();

  const sorted = useMemo(() => {
    const matching = trimmedQuery
      ? guards.filter(
          (g) =>
            g.full_name.toLowerCase().includes(trimmedQuery) ||
            g.email.toLowerCase().includes(trimmedQuery) ||
            (g.phone ?? "").toLowerCase().includes(trimmedQuery),
        )
      : guards;

    // On-duty guards first, then alphabetical within each group.
    return [...matching].sort((a, b) => {
      const aOnDuty = Boolean(onDutySince[a.id]);
      const bOnDuty = Boolean(onDutySince[b.id]);
      if (aOnDuty !== bOnDuty) return aOnDuty ? -1 : 1;
      return a.full_name.localeCompare(b.full_name);
    });
  }, [guards, onDutySince, trimmedQuery]);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/40"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search guards by name, email or phone"
          className="h-12 w-full rounded-[20px] border border-navy/15 bg-white pl-11 pr-3 text-base text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
      </div>

      {sorted.length === 0 ? (
        <p className="text-sm text-navy/60">No guards match this search.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {sorted.map((guard) => (
            <GuardRow key={guard.id} guard={guard} onDutySince={onDutySince[guard.id]} />
          ))}
        </ul>
      )}
    </div>
  );
}
