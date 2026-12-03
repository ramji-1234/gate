"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Home, Mail, Phone, Trash2, User } from "lucide-react";
import { removeResident, updateResident } from "./actions";
import { Button } from "@/components/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Avatar } from "@/components/avatar";
import { useToast } from "@/components/toast-provider";

type House = { id: string; label: string };
type Resident = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  house_id: string | null;
  avatar_url: string | null;
};

const inputClass = "h-12 rounded-[20px] border border-navy/15 bg-white px-3 text-base text-navy";

export function ResidentRow({ resident, houses }: { resident: Resident; houses: House[] }) {
  const [editing, setEditing] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();
  const houseLabel = houses.find((h) => h.id === resident.house_id)?.label ?? "No house";

  // onSubmit + preventDefault (rather than passing saveEdit as the
  // form's action) so React doesn't reset the uncontrolled fields the
  // moment the action function returns - which would otherwise wipe out
  // what the manager just typed right as a failed-save error appears.
  function saveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateResident(resident.id, {
        fullName: String(formData.get("full_name") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        houseId: String(formData.get("house_id") ?? ""),
      });
      if (!res.ok) {
        showToast("error", res.message);
        return;
      }
      setEditing(false);
      showToast("success", "Resident details updated");
      router.refresh();
    });
  }

  if (editing) {
    return (
      <li className="rounded-[20px] bg-white p-4 shadow-sm">
        <form onSubmit={saveEdit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Name</span>
            <input name="full_name" defaultValue={resident.full_name} required className={inputClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Phone</span>
            <input name="phone" type="tel" inputMode="tel" defaultValue={resident.phone ?? ""} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">House</span>
            <div className="relative">
              <select
                name="house_id"
                defaultValue={resident.house_id ?? ""}
                required
                className={`${inputClass} w-full appearance-none pr-11`}
              >
                <option value="" disabled>
                  Choose a house
                </option>
                {houses.map((house) => (
                  <option key={house.id} value={house.id}>
                    {house.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/50"
                aria-hidden="true"
              />
            </div>
          </label>
          <div className="flex gap-2">
            <Button type="submit" size="sm">
              Save
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="rounded-[20px] bg-white p-4 shadow-sm">
      <div className="mb-1 flex items-center gap-2.5">
        <Avatar
          src={resident.avatar_url}
          size={36}
          fallback={<User className="h-4 w-4 text-navy/40" aria-hidden="true" />}
        />
        <p className="text-base font-semibold text-navy">{resident.full_name}</p>
      </div>
      <p className="flex items-center gap-1.5 text-sm text-navy/60">
        <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {resident.email}
      </p>
      <p className="flex items-center gap-1.5 text-sm text-navy/60">
        <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {houseLabel}
      </p>
      {resident.phone ? (
        <a href={`tel:${resident.phone}`} className="flex items-center gap-1.5 text-sm font-semibold text-accent">
          <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Call {resident.phone}
        </a>
      ) : null}
      <div className="mt-3 flex gap-2">
        <Button type="button" variant="outline" size="sm" className="flex-1" onClick={() => setEditing(true)}>
          Edit
        </Button>
        <ConfirmDialog
          triggerLabel="Remove"
          triggerIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
          triggerClassName="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[20px] border-2 border-danger text-sm font-semibold text-danger active:bg-danger/5"
          title={`Remove ${resident.full_name}?`}
          description="This deletes their login entirely. They won't be able to sign in again, and this can't be undone."
          confirmLabel="Remove"
          onConfirm={async () => {
            const res = await removeResident(resident.id);
            if (!res.ok) {
              showToast("error", res.message);
              return;
            }
            showToast("success", `${resident.full_name} removed`);
            router.refresh();
          }}
        />
      </div>
    </li>
  );
}
