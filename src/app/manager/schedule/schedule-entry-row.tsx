"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ChevronDown, Pencil, Trash2, User } from "lucide-react";
import { removeScheduleEntry, updateScheduleEntry } from "./actions";
import { Button } from "@/components/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DateField } from "@/components/date-field";
import { useToast } from "@/components/toast-provider";
import { DUTY_SHIFT_KEYS, DUTY_SHIFTS, type DutyShiftKey } from "@/lib/duty-schedule";

export type ScheduleEntry = {
  id: string;
  guard_id: string;
  guard_name: string;
  duty_date: string;
  shift: DutyShiftKey;
  status: "scheduled" | "cancelled";
  note: string | null;
};

type Guard = { id: string; full_name: string };

const inputClass = "h-11 rounded-[20px] border border-navy/15 bg-white px-3 text-sm text-navy";

export function ScheduleEntryRow({ entry, guards }: { entry: ScheduleEntry; guards: Guard[] }) {
  const [editing, setEditing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();

  // onSubmit + preventDefault (not <form action>) so a failed save leaves
  // whatever the manager just edited on screen instead of React resetting
  // the form's uncontrolled fields the moment the action returns.
  function saveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        const res = await updateScheduleEntry(entry.id, {
          guardId: String(formData.get("guardId") ?? ""),
          dutyDate: String(formData.get("dutyDate") ?? ""),
          shift: String(formData.get("shift") ?? ""),
          status: String(formData.get("status") ?? ""),
          note: String(formData.get("note") ?? ""),
        });
        if (!res.ok) {
          setFormError(res.message);
          return;
        }
        setFormError(null);
        setEditing(false);
        router.refresh();
        showToast("success", "Schedule updated");
      } catch {
        setFormError("Could not save changes. Please try again.");
      }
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
            <span className="text-xs font-semibold text-navy">Guard</span>
            <div className="relative">
              <select
                name="guardId"
                defaultValue={entry.guard_id}
                required
                className={`${inputClass} w-full appearance-none pr-11`}
              >
                {guards.map((guard) => (
                  <option key={guard.id} value={guard.id}>
                    {guard.full_name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/50"
                aria-hidden="true"
              />
            </div>
          </label>
          <div className="flex gap-3">
            <label className="flex flex-1 flex-col gap-1">
              <span className="text-xs font-semibold text-navy">Date</span>
              <DateField name="dutyDate" defaultValue={entry.duty_date} required className="h-11 px-3 text-sm" />
            </label>
            <label className="flex flex-1 flex-col gap-1">
              <span className="text-xs font-semibold text-navy">Shift</span>
              <div className="relative">
                <select
                  name="shift"
                  defaultValue={entry.shift}
                  required
                  className={`${inputClass} w-full appearance-none pr-11`}
                >
                  {DUTY_SHIFT_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {DUTY_SHIFTS[key].label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/50"
                  aria-hidden="true"
                />
              </div>
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-navy">Status</span>
            <div className="relative">
              <select
                name="status"
                defaultValue={entry.status}
                required
                className={`${inputClass} w-full appearance-none pr-11`}
              >
                <option value="scheduled">Scheduled</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/50"
                aria-hidden="true"
              />
            </div>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-navy">Note (optional)</span>
            <input
              name="note"
              defaultValue={entry.note ?? ""}
              placeholder="e.g. swapped with Peter"
              className={inputClass}
            />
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
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 shrink-0 text-navy/40" aria-hidden="true" />
          <p className="text-base font-semibold text-navy">{entry.guard_name}</p>
        </div>
        <span
          className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
            entry.status === "scheduled" ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
          }`}
        >
          {entry.status === "scheduled" ? DUTY_SHIFTS[entry.shift].label : "Cancelled"}
        </span>
      </div>
      {entry.note ? <p className="mt-1 text-sm text-navy/60">{entry.note}</p> : null}
      <div className="mt-3 flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1"
          icon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={() => setEditing(true)}
        >
          Edit
        </Button>
        <ConfirmDialog
          triggerLabel="Remove"
          triggerIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
          triggerClassName="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[20px] border-2 border-danger text-sm font-semibold text-danger active:bg-danger/5"
          title="Remove this shift assignment?"
          description={`This removes ${entry.guard_name}'s ${DUTY_SHIFTS[entry.shift].label.toLowerCase()} shift on this date entirely, with no record kept. To mark it cancelled instead (keeping a record), use Edit.`}
          confirmLabel="Remove"
          onConfirm={async () => {
            try {
              const res = await removeScheduleEntry(entry.id);
              if (!res.ok) {
                showToast("error", res.message);
                return;
              }
              showToast("success", "Assignment removed");
              router.refresh();
            } catch {
              showToast("error", "Could not remove that assignment. Please try again.");
            }
          }}
        />
      </div>
    </li>
  );
}
