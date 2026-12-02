"use client";

import { useState } from "react";

export type VisitsChartDay = {
  dateIso: string;
  label: string;
  allowed: number;
  denied: number;
};

const CHART_HEIGHT = 120;
const GAP = 2;

// A compact stacked bar chart: one bar per day, allowed visits on the
// bottom in green, denied on top in red. Tapping, hovering or focusing a
// bar shows the exact breakdown; the total is always visible above the
// bar, and a screen-reader-only table carries every number too.
export function VisitsChart({ days }: { days: VisitsChartDay[] }) {
  const [activeDay, setActiveDay] = useState<string | null>(null);
  const max = Math.max(1, ...days.map((d) => d.allowed + d.denied));
  const scale = (CHART_HEIGHT - GAP) / max;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4 text-xs font-medium text-navy/60">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-success" aria-hidden="true" />
          Allowed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-danger" aria-hidden="true" />
          Denied
        </span>
      </div>

      <div className="flex items-end justify-between gap-2">
        {days.map((day) => {
          const total = day.allowed + day.denied;
          const deniedH = day.denied * scale;
          const allowedH = day.allowed * scale;
          const isActive = activeDay === day.dateIso;

          return (
            <div key={day.dateIso} className="relative flex flex-1 flex-col items-center gap-1">
              {isActive ? (
                <div className="absolute bottom-full z-10 mb-1 flex flex-col items-center gap-1 whitespace-nowrap rounded-[12px] bg-navy px-2.5 py-1.5 text-xs text-white shadow-lg">
                  <span className="font-semibold">{day.label}</span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success" aria-hidden="true" />
                    <strong>{day.allowed}</strong> allowed
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-danger" aria-hidden="true" />
                    <strong>{day.denied}</strong> denied
                  </span>
                </div>
              ) : null}

              <span className="text-xs font-semibold text-navy/70">{total > 0 ? total : ""}</span>

              <button
                type="button"
                className="flex w-full max-w-[28px] flex-col justify-end overflow-hidden rounded-t-[4px] bg-bg outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                style={{ height: CHART_HEIGHT }}
                onMouseEnter={() => setActiveDay(day.dateIso)}
                onMouseLeave={() => setActiveDay(null)}
                onFocus={() => setActiveDay(day.dateIso)}
                onBlur={() => setActiveDay(null)}
                onClick={() => setActiveDay((d) => (d === day.dateIso ? null : day.dateIso))}
                aria-label={`${day.label}: ${day.allowed} allowed, ${day.denied} denied`}
              >
                <div style={{ height: deniedH }} className="w-full bg-danger" />
                <div style={{ height: GAP }} className="w-full shrink-0 bg-bg" />
                <div style={{ height: allowedH }} className="w-full bg-success" />
              </button>

              <span className="text-[11px] text-navy/50">{day.label}</span>
            </div>
          );
        })}
      </div>

      {/* sr-only on the <table> itself doesn't work: a table's auto layout
          algorithm grows the box to fit its columns regardless of the
          width:1px the class sets, and that extra width was widening the
          whole page on narrow screens. Putting sr-only on a wrapping div
          clips it instead, since a div's box isn't resized by its content
          the way a table's is. */}
      <div className="sr-only">
        <table>
          <caption>Visits allowed and denied per day for the last 7 days. See the Log tab for full detail.</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Allowed</th>
              <th scope="col">Denied</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.dateIso}>
                <th scope="row">{day.label}</th>
                <td>{day.allowed}</td>
                <td>{day.denied}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
