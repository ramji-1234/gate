"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Mail, Phone, ShieldCheck, Trash2, User } from "lucide-react";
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();

  // A plain function passed to <form action> is still an Action, and
  // React resets the form's uncontrolled fields once it returns - even
  // on a failed save, wiping out what the manager just typed right as
  // the error message appears. Using onSubmit + preventDefault instead
  // keeps the DOM form (and whatever's still in it) untouched.
  function saveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateGuard(guard.id, {
        fullName: String(formData.get("full_name") ?? ""),
        email: String(formData.get("email") ?? ""),
        phone: String(formData.get("phone") ?? ""),
      });
      if (!res.ok) {
        setFormError(res.message ?? null);
        setFieldErrors(res.fieldErrors ?? {});
        return;
      }
      setFormError(null);
      setFieldErrors({});
      setEditing(false);
      router.refresh();
      showToast("success", "Guard details updated");
    });
  }

  if (editing) {
    return (
      <li className="rounded-[20px] bg-white p-4 shadow-sm">
        <form onSubmit={saveEdit} className="flex flex-col gap-3">
          {formError ? (
            <p className="flex items-start gap-1.5 text-sm font-medium text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {formError}
            </p>
          ) : null}
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Name</span>
            <input name="full_name" defaultValue={guard.full_name} required className={inputClass} />
            {fieldErrors.fullName ? <span className="text-xs text-danger">{fieldErrors.fullName}</span> : null}
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Email (their login)</span>
            <input name="email" type="email" defaultValue={guard.email} required className={inputClass} />
            {fieldErrors.email ? <span className="text-xs text-danger">{fieldErrors.email}</span> : null}
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Phone</span>
            <input name="phone" type="tel" inputMode="tel" defaultValue={guard.phone ?? ""} className={inputClass} />
            {fieldErrors.phone ? <span className="text-xs text-danger">{fieldErrors.phone}</span> : null}
          </label>
          <div className="flex gap-2">
            <Button type="submit" size="sm">
              Save
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEditing(false);
                setFormError(null);
                setFieldErrors({});
              }}
            >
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
          <span
            title={`On duty since ${onDutySince}`}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            On duty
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
            router.refresh();
          }}
        />
      </div>
    </li>
  );
}
