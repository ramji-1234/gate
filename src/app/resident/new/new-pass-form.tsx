"use client";

import { useState } from "react";
import { createPass } from "./actions";

const DAYS: { value: number; label: string }[] = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 7, label: "Sun" },
];

const inputClass =
  "h-14 rounded-xl border border-navy/15 bg-white px-4 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30";

export function NewPassForm() {
  const [passType, setPassType] = useState<"one_visit" | "recurring">("one_visit");

  return (
    <form action={createPass} className="flex flex-col gap-5">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Visitor name</span>
        <input name="visitor_name" required className={inputClass} placeholder="e.g. John Banda" />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Visitor WhatsApp number</span>
        <input
          name="visitor_phone"
          required
          type="tel"
          inputMode="tel"
          className={inputClass}
          placeholder="077 123 4567 or +27 82 123 4567"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Vehicle plate (optional)</span>
        <input name="vehicle_plate" className={inputClass} placeholder="e.g. ABC 1234" />
      </label>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Visit type</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPassType("one_visit")}
            className={`h-14 flex-1 rounded-xl text-lg font-semibold ${
              passType === "one_visit" ? "bg-navy text-white" : "border border-navy/15 bg-white text-navy"
            }`}
          >
            One visit
          </button>
          <button
            type="button"
            onClick={() => setPassType("recurring")}
            className={`h-14 flex-1 rounded-xl text-lg font-semibold ${
              passType === "recurring" ? "bg-navy text-white" : "border border-navy/15 bg-white text-navy"
            }`}
          >
            Recurring
          </button>
        </div>
        <input type="hidden" name="pass_type" value={passType} />
      </div>

      {passType === "one_visit" ? (
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-navy">Visit date</span>
          <input name="visit_date" type="date" required className={inputClass} />
        </label>
      ) : (
        <>
          <div className="flex gap-3">
            <label className="flex flex-1 flex-col gap-1">
              <span className="text-sm font-semibold text-navy">From date</span>
              <input name="valid_from" type="date" required className={inputClass} />
            </label>
            <label className="flex flex-1 flex-col gap-1">
              <span className="text-sm font-semibold text-navy">To date</span>
              <input name="valid_until" type="date" required className={inputClass} />
            </label>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Days of the week</span>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => (
                <label
                  key={day.value}
                  className="flex h-12 items-center gap-2 rounded-xl border border-navy/15 bg-white px-3 text-base font-medium text-navy has-checked:border-accent has-checked:bg-accent/10"
                >
                  <input type="checkbox" name="recurring_days" value={day.value} className="h-5 w-5" />
                  {day.label}
                </label>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="flex gap-3">
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-sm font-semibold text-navy">Arrival from</span>
          <input name="arrival_time_start" type="time" required defaultValue="08:00" className={inputClass} />
        </label>
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-sm font-semibold text-navy">Arrival until</span>
          <input name="arrival_time_end" type="time" required defaultValue="18:00" className={inputClass} />
        </label>
      </div>

      <button
        type="submit"
        className="mt-2 h-14 rounded-xl bg-accent text-lg font-semibold text-white active:bg-accent/80"
      >
        Create pass
      </button>
    </form>
  );
}
