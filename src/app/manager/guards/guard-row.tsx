"use client";

import { useState, useTransition } from "react";
import { removeGuard, updateGuard } from "./actions";

type Guard = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
};

const inputClass = "h-12 rounded-xl border border-navy/15 bg-white px-3 text-base text-navy";

export function GuardRow({ guard }: { guard: Guard }) {
  const [editing, setEditing] = useState(false);
  const [, startTransition] = useTransition();

  function saveEdit(formData: FormData) {
    startTransition(async () => {
      await updateGuard(guard.id, formData);
      setEditing(false);
    });
  }

  if (editing) {
    return (
      <li className="rounded-2xl bg-white p-4 shadow-sm">
        <form action={saveEdit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Name</span>
            <input name="full_name" defaultValue={guard.full_name} required className={inputClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Phone</span>
            <input name="phone" defaultValue={guard.phone ?? ""} className={inputClass} />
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
      <p className="text-base font-semibold text-navy">{guard.full_name}</p>
      <p className="text-sm text-navy/60">{guard.email}</p>
      {guard.phone ? <p className="text-sm text-navy/60">{guard.phone}</p> : null}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="h-10 flex-1 rounded-xl border border-navy/20 text-sm font-semibold text-navy"
        >
          Edit
        </button>
        <form action={removeGuard.bind(null, guard.id)} className="flex-1">
          <button type="submit" className="h-10 w-full rounded-xl border border-danger text-sm font-semibold text-danger">
            Remove
          </button>
        </form>
      </div>
    </li>
  );
}
