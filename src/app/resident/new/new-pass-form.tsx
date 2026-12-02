"use client";

import { useRef, useState } from "react";
import { Car, Phone, Star, User, X } from "lucide-react";
import { createPass, deleteSavedVisitor } from "./actions";
import { Button } from "@/components/button";
import { DateField } from "@/components/date-field";

type SavedVisitor = {
  id: string;
  full_name: string;
  phone: string | null;
  vehicle_plate: string | null;
};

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
  "h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30";

export function NewPassForm({ savedVisitors }: { savedVisitors: SavedVisitor[] }) {
  const [passType, setPassType] = useState<"one_visit" | "recurring">("one_visit");
  const [visitors, setVisitors] = useState(savedVisitors);

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const plateRef = useRef<HTMLInputElement>(null);

  function applySavedVisitor(visitor: SavedVisitor) {
    if (nameRef.current) nameRef.current.value = visitor.full_name;
    if (phoneRef.current) phoneRef.current.value = visitor.phone ?? "";
    if (plateRef.current) plateRef.current.value = visitor.vehicle_plate ?? "";
  }

  async function removeSavedVisitor(id: string) {
    setVisitors((prev) => prev.filter((v) => v.id !== id));
    await deleteSavedVisitor(id);
  }

  return (
    <form action={createPass} className="flex flex-col gap-5">
      {visitors.length > 0 ? (
        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
            <Star className="h-4 w-4 text-accent" aria-hidden="true" />
            Saved visitors
          </span>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {visitors.map((visitor) => (
              <div
                key={visitor.id}
                className="flex shrink-0 items-center gap-2 rounded-[20px] border border-navy/15 bg-white py-2 pl-4 pr-2 text-sm font-medium text-navy"
              >
                <button type="button" onClick={() => applySavedVisitor(visitor)} className="whitespace-nowrap">
                  {visitor.full_name}
                </button>
                <button
                  type="button"
                  onClick={() => removeSavedVisitor(visitor.id)}
                  aria-label={`Forget ${visitor.full_name}`}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-navy/40 active:bg-navy/5"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <label className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <User className="h-4 w-4 text-navy/50" aria-hidden="true" />
          Visitor name
        </span>
        <input ref={nameRef} name="visitor_name" required className={inputClass} placeholder="e.g. John Banda" />
      </label>

      <label className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <Phone className="h-4 w-4 text-navy/50" aria-hidden="true" />
          Visitor WhatsApp number
        </span>
        <input
          ref={phoneRef}
          name="visitor_phone"
          required
          type="tel"
          inputMode="tel"
          className={inputClass}
          placeholder="077 123 4567 or +27 82 123 4567"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <Car className="h-4 w-4 text-navy/50" aria-hidden="true" />
          Vehicle plate (optional)
        </span>
        <input ref={plateRef} name="vehicle_plate" className={inputClass} placeholder="e.g. ABC 1234" />
      </label>

      <label className="flex items-center gap-2 rounded-[20px] bg-white px-4 py-3 text-sm font-medium text-navy">
        <input type="checkbox" name="remember_visitor" className="h-5 w-5" />
        Remember this visitor for next time
      </label>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Visit type</span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={passType === "one_visit" ? "secondary" : "outline"}
            size="lg"
            onClick={() => setPassType("one_visit")}
          >
            One visit
          </Button>
          <Button
            type="button"
            variant={passType === "recurring" ? "secondary" : "outline"}
            size="lg"
            onClick={() => setPassType("recurring")}
          >
            Recurring
          </Button>
        </div>
        <input type="hidden" name="pass_type" value={passType} />
      </div>

      {passType === "one_visit" ? (
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-navy">Visit date</span>
          <DateField name="visit_date" required className="h-14 px-4 text-lg" />
        </label>
      ) : (
        <>
          <div className="flex gap-3">
            <label className="flex flex-1 flex-col gap-1">
              <span className="text-sm font-semibold text-navy">From date</span>
              <DateField name="valid_from" required className="h-14 px-4 text-lg" />
            </label>
            <label className="flex flex-1 flex-col gap-1">
              <span className="text-sm font-semibold text-navy">To date</span>
              <DateField name="valid_until" required className="h-14 px-4 text-lg" />
            </label>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Days of the week</span>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => (
                <label
                  key={day.value}
                  className="flex h-12 items-center gap-2 rounded-[20px] border border-navy/15 bg-white px-3 text-base font-medium text-navy has-checked:border-accent has-checked:bg-accent/10"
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

      <Button type="submit" size="lg" className="mt-2" loadingText="Creating pass...">
        Create pass
      </Button>
    </form>
  );
}
