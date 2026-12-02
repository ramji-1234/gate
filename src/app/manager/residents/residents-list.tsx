"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ResidentRow } from "./resident-row";

type House = { id: string; label: string };
type Resident = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  house_id: string | null;
  avatar_url: string | null;
};

export function ResidentsList({ residents, houses }: { residents: Resident[]; houses: House[] }) {
  const [query, setQuery] = useState("");
  const trimmedQuery = query.trim().toLowerCase();

  const houseLabelById = useMemo(() => new Map(houses.map((h) => [h.id, h.label.toLowerCase()])), [houses]);

  const filtered = useMemo(() => {
    if (!trimmedQuery) return residents;
    return residents.filter(
      (r) =>
        r.full_name.toLowerCase().includes(trimmedQuery) ||
        r.email.toLowerCase().includes(trimmedQuery) ||
        (r.phone ?? "").toLowerCase().includes(trimmedQuery) ||
        (r.house_id ? (houseLabelById.get(r.house_id) ?? "") : "").includes(trimmedQuery),
    );
  }, [residents, trimmedQuery, houseLabelById]);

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
          placeholder="Search residents by name, email, phone or house"
          className="h-12 w-full rounded-[20px] border border-navy/15 bg-white pl-11 pr-3 text-base text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-navy/60">No residents match this search.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filtered.map((resident) => (
            <ResidentRow key={resident.id} resident={resident} houses={houses} />
          ))}
        </ul>
      )}
    </div>
  );
}
