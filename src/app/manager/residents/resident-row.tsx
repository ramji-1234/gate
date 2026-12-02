"use client";

import { useState, useTransition } from "react";
import { removeResident, updateResident } from "./actions";

type House = { id: string; label: string };
type Resident = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  house_id: string | null;
};

const inputClass = "h-12 rounded-xl border border-navy/15 bg-white px-3 text-base text-navy";

export function ResidentRow({ resident, houses }: { resident: Resident; houses: House[] }) {
  const [editing, setEditing] = useState(false);
  const [, startTransition] = useTransition();
  const houseLabel = houses.find((h) => h.id === resident.house_id)?.label ?? "No house";

  function saveEdit(formData: FormData) {
    startTransition(async () => {
      await updateResident(resident.id, formData);
      setEditing(false);
    });
  }

  if (editing) {
    return (
      <li className="rounded-2xl bg-white p-4 shadow-sm">
        <form action={saveEdit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Name</span>
            <input name="full_name" defaultValue={resident.full_name} required className={inputClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Phone</span>
            <input name="phone" defaultValue={resident.phone ?? ""} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">House</span>
            <select name="house_id" defaultValue={resident.house_id ?? ""} required className={inputClass}>
              <option value="" disabled>
                Choose a house
              </option>
              {houses.map((house) => (
                <option key={house.id} value={house.id}>
                  {house.label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-2">
            <button type="submit" className="h-11 flex-1 rounded-xl bg-accent text-sm font-semibold text-white">
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="h-11 flex-1 rounded-xl border border-navy/20 text-sm font-semibold text-navy"
            >
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="text-base font-semibold text-navy">{resident.full_name}</p>
      <p className="text-sm text-navy/60">{resident.email}</p>
      <p className="text-sm text-navy/60">
        {houseLabel}
        {resident.phone ? ` · ${resident.phone}` : ""}
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="h-10 flex-1 rounded-xl border border-navy/20 text-sm font-semibold text-navy"
        >
          Edit
        </button>
        <form action={removeResident.bind(null, resident.id)} className="flex-1">
          <button type="submit" className="h-10 w-full rounded-xl border border-danger text-sm font-semibold text-danger">
            Remove
          </button>
        </form>
      </div>
    </li>
  );
}
