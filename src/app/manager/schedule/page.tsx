import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AddScheduleEntryForm } from "./add-schedule-entry-form";
import { ScheduleEntryRow, type ScheduleEntry } from "./schedule-entry-row";
import { ShareScheduleButton } from "./share-schedule-button";
import {
  DUTY_SHIFT_KEYS,
  DUTY_SHIFTS,
  buildScheduleShareText,
  shiftByWeek,
  weekDatesContaining,
  type DutyShiftKey,
} from "@/lib/duty-schedule";
import { formatHarareDateShort, harareDateOf, harareToday, harareWeekdayLong } from "@/lib/time";

// Shape AND real-calendar-date validity: "2026-02-30" passes a shape-only
// regex and silently rolls over to March 2 (JS Date normalizes out-of-
// range days), landing the manager on the wrong week with no indication
// anything was off. Round-tripping through harareDateOf catches that.
function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && harareDateOf(parsed) === value;
}

type ScheduleRow = {
  id: string;
  guard_id: string;
  duty_date: string;
  shift: DutyShiftKey;
  status: "scheduled" | "cancelled";
  note: string | null;
  guard: { full_name: string } | null;
};

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const { profile, estateName } = await requireProfile();
  const { week } = await searchParams;

  const anchor = week && isValidIsoDate(week) ? week : harareToday();
  const dates = weekDatesContaining(anchor);
  const weekStart = dates[0];
  const weekEnd = dates[6];

  const supabase = await createClient();
  const [
    { data: guards, error: guardsError },
    { data: entries, error: entriesError },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name")
      .eq("estate_id", profile.estate_id)
      .eq("role", "guard")
      .order("full_name"),
    supabase
      .from("duty_schedule")
      // duty_schedule has two foreign keys into profiles (guard_id and
      // created_by), so the embed needs an explicit hint - left ambiguous,
      // PostgREST errors the whole query and every shift would silently
      // render as "Unassigned".
      .select("id, guard_id, duty_date, shift, status, note, guard:profiles!duty_schedule_guard_id_fkey(full_name)")
      .eq("estate_id", profile.estate_id)
      .gte("duty_date", weekStart)
      .lte("duty_date", weekEnd)
      .order("duty_date")
      .order("shift"),
  ]);

  if (guardsError) {
    console.error("profiles (guards) query failed", guardsError);
  }
  if (entriesError) {
    console.error("duty_schedule query failed", entriesError);
  }

  // A failed query must never be treated as "no guards" / "no shifts" -
  // that reads as a real, empty state instead of the actual problem, and
  // for entries specifically would make "Share this week" send a roster
  // claiming everyone is unassigned.
  const guardList = guardsError ? [] : guards ?? [];
  const entryRows = entriesError ? [] : ((entries ?? []) as unknown as ScheduleRow[]);
  const entryList: ScheduleEntry[] = entryRows.map((row) => ({
    id: row.id,
    guard_id: row.guard_id,
    guard_name: row.guard?.full_name ?? "Unknown guard",
    duty_date: row.duty_date,
    shift: row.shift,
    status: row.status,
    note: row.note,
  }));

  const shareText = buildScheduleShareText(
    estateName,
    dates,
    entryList.map(({ duty_date, shift, status, guard_name }) => ({ duty_date, shift, status, guard_name })),
  );

  const entriesByDateShift = new Map<string, ScheduleEntry[]>();
  for (const entry of entryList) {
    const key = `${entry.duty_date}|${entry.shift}`;
    const list = entriesByDateShift.get(key) ?? [];
    list.push(entry);
    entriesByDateShift.set(key, list);
  }

  return (
    <>
      <section className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <CalendarDays className="h-5 w-5 text-navy/50" aria-hidden="true" />
          Assign a shift
        </h2>
        {guardsError ? (
          <p className="text-sm font-medium text-danger">Couldn&apos;t load your guards. Refresh the page to try again.</p>
        ) : guardList.length === 0 ? (
          <p className="text-sm text-navy/60">Add a guard first, then you can schedule their shifts here.</p>
        ) : (
          <AddScheduleEntryForm guards={guardList} />
        )}
      </section>

      <div className="flex items-center justify-between gap-2">
        <Link
          href={`/manager/schedule?week=${shiftByWeek(weekStart, -1)}`}
          aria-label="Previous week"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-navy shadow-sm active:scale-95"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
        <p className="text-sm font-semibold text-navy">
          {formatHarareDateShort(weekStart)} - {formatHarareDateShort(weekEnd)}
        </p>
        <Link
          href={`/manager/schedule?week=${shiftByWeek(weekStart, 1)}`}
          aria-label="Next week"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-navy shadow-sm active:scale-95"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {entriesError ? (
        <div className="rounded-[20px] border border-dashed border-danger/30 bg-white p-4 text-center">
          <p className="text-sm font-semibold text-danger">Couldn&apos;t load this week&apos;s schedule.</p>
          <p className="mt-1 text-xs text-navy/60">Refresh the page to try again.</p>
        </div>
      ) : (
        <>
          <ShareScheduleButton text={shareText} />
          <div className="flex flex-col gap-4">
            {dates.map((date) => (
              <div key={date} className="flex flex-col gap-2">
                <h3 className="text-sm font-bold text-navy">
                  {date === harareToday() ? `${harareWeekdayLong(date)} (Today)` : harareWeekdayLong(date)}
                </h3>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {DUTY_SHIFT_KEYS.map((shiftKey) => {
                    const shiftEntries = entriesByDateShift.get(`${date}|${shiftKey}`) ?? [];
                    return (
                      <div key={shiftKey} className="flex flex-col gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-navy/50">
                          {DUTY_SHIFTS[shiftKey].label} · {DUTY_SHIFTS[shiftKey].start}-{DUTY_SHIFTS[shiftKey].end}
                        </p>
                        {shiftEntries.length === 0 ? (
                          <p className="rounded-[20px] border border-dashed border-navy/20 bg-white p-3 text-sm text-navy/50">
                            Unassigned
                          </p>
                        ) : (
                          <ul className="flex flex-col gap-2">
                            {shiftEntries.map((entry) => (
                              <ScheduleEntryRow key={entry.id} entry={entry} guards={guardList} />
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
