"use client";

import { useState } from "react";
import { Calendar } from "lucide-react";
import { formatHarareDateShort } from "@/lib/time";

// A native date input, so the picker, keyboard and mobile behaviour all
// stay native, but shown through a day-month-year overlay instead of the
// browser's own (often different) locale format.
export function DateField({
  name,
  defaultValue = "",
  required,
  className = "h-12 px-3 text-base",
}: {
  name: string;
  defaultValue?: string;
  required?: boolean;
  className?: string;
}) {
  const [value, setValue] = useState(defaultValue);

  return (
    <div className="relative">
      <input
        type="date"
        name={name}
        required={required}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label="Choose a date"
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
      <div
        className={`pointer-events-none flex items-center justify-between gap-2 rounded-[20px] border border-navy/15 bg-white text-navy ${className}`}
      >
        <span className={value ? "" : "text-navy/40"}>{value ? formatHarareDateShort(value) : "Choose a date"}</span>
        <Calendar className="h-4 w-4 shrink-0 text-navy/40" aria-hidden="true" />
      </div>
    </div>
  );
}
