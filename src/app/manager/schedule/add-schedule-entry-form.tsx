"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, ChevronDown } from "lucide-react";
import { addScheduleEntry } from "./actions";
import { Button } from "@/components/button";
import { DateField } from "@/components/date-field";
import { useToast } from "@/components/toast-provider";
import { DUTY_SHIFT_KEYS, DUTY_SHIFTS } from "@/lib/duty-schedule";

type Guard = { id: string; full_name: string };

const inputClass = "h-12 rounded-[20px] border border-navy/15 bg-white px-3 text-base text-navy";

export function AddScheduleEntryForm({ guards }: { guards: Guard[] }) {
  const [formError, setFormError] = useState<string | null>(null);
  // DateField keeps its own internal display state, so clearing the form
  // after a successful add means remounting it (via this key) rather than
  // resetting a value we don't control from here.
  const [formKey, setFormKey] = useState(0);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const guardId = String(formData.get("guardId") ?? "");
    const dutyDate = String(formData.get("dutyDate") ?? "");
    const shift = String(formData.get("shift") ?? "");

    startTransition(async () => {
      try {
        const res = await addScheduleEntry({ guardId, dutyDate, shift });
        if (!res.ok) {
          setFormError(res.message);
          return;
        }
        setFormError(null);
        const guardName = guards.find((g) => g.id === guardId)?.full_name ?? "Guard";
        showToast("success", `${guardName} added to the schedule`);
        setFormKey((k) => k + 1);
        router.refresh();
      } catch {
        setFormError("Could not add that assignment. Please try again.");
      }
    });
  }

  return (
    <form key={formKey} onSubmit={submit} className="grid grid-cols-1 gap-3 lg:grid-cols-4">
      {formError ? <p className="text-sm font-medium text-danger lg:col-span-4">{formError}</p> : null}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Guard</span>
        <div className="relative">
          <select name="guardId" defaultValue="" required className={`${inputClass} w-full appearance-none pr-11`}>
            <option value="" disabled>
              Choose a guard
            </option>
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
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Date</span>
        <DateField name="dutyDate" required />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Shift</span>
        <div className="relative">
          <select name="shift" defaultValue="day" required className={`${inputClass} w-full appearance-none pr-11`}>
            {DUTY_SHIFT_KEYS.map((key) => (
              <option key={key} value={key}>
                {DUTY_SHIFTS[key].label} ({DUTY_SHIFTS[key].start}-{DUTY_SHIFTS[key].end})
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/50"
            aria-hidden="true"
          />
        </div>
      </label>
      <Button
        type="submit"
        icon={<CalendarPlus className="h-5 w-5" aria-hidden="true" />}
        loading={pending}
        className="self-end"
      >
        Add to schedule
      </Button>
    </form>
  );
}
