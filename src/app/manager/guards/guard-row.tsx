"use client";

import { useState, useTransition } from "react";
import { Mail, Phone, ShieldCheck, Trash2, User } from "lucide-react";
import { removeGuard, updateGuard } from "./actions";
import { Button } from "@/components/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Avatar } from "@/components/avatar";
import { useToast } from "@/components/toast-provider";

type Guard = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
};

const inputClass = "h-12 rounded-[20px] border border-navy/15 bg-white px-3 text-base text-navy";

export function GuardRow({ guard, onDutySince }: { guard: Guard; onDutySince?: string }) {
  const [editing, setEditing] = useState(false);
  const [, startTransition] = useTransition();
  const { showToast } = useToast();

  function saveEdit(formData: FormData) {
    startTransition(async () => {
      const res = await updateGuard(guard.id, {
        fullName: String(formData.get("full_name") ?? ""),
        phone: String(formData.get("phone") ?? ""),
      });
      if (!res.ok) {
        showToast("error", res.message);
        return;
      }
      setEditing(false);
      showToast("success", "Guard details updated");
    });
  }

  if (editing) {
    return (
      <li className="rounded-[20px] bg-white p-4 shadow-sm">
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
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Avatar
            src={guard.avatar_url}
            size={36}
            fallback={<User className="h-4 w-4 text-navy/40" aria-hidden="true" />}
          />
          <p className="text-base font-semibold text-navy">{guard.full_name}</p>
        </div>
        {onDutySince ? (
          <span className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            On duty since {onDutySince}
          </span>
        ) : null}
      </div>
      <p className="flex items-center gap-1.5 text-sm text-navy/60">
        <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {guard.email}
      </p>
      {guard.phone ? (
        <a href={`tel:${guard.phone}`} className="flex items-center gap-1.5 text-sm font-semibold text-accent">
          <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Call {guard.phone}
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
          title={`Remove ${guard.full_name}?`}
          description="This deletes their login entirely. They won't be able to sign in again, and this can't be undone."
          confirmLabel="Remove"
          onConfirm={async () => {
            const res = await removeGuard(guard.id);
            if (!res.ok) {
              showToast("error", res.message);
              return;
            }
            showToast("success", `${guard.full_name} removed`);
          }}
        />
      </div>
    </li>
  );
}
