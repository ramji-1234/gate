import Link from "next/link";
import { Car, CheckCircle2, ClipboardList, Home, Phone, ShieldCheck, User, XCircle } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LinkButton } from "@/components/link-button";
import { Avatar } from "@/components/avatar";
import { VisitsChart, type VisitsChartDay } from "@/components/visits-chart";
import {
  formatHarareClockTime,
  harareDateOf,
  harareDayRangeUtc,
  harareDaysAgo,
  harareToday,
  harareWeekdayLong,
  harareWeekdayShort,
} from "@/lib/time";

const VISITS_PREVIEW_COUNT = 6;
const CHART_DAYS = 7;

type VisitRow = {
  id: string;
  result: "allowed" | "denied";
  reason: string | null;
  time_in: string;
  visitor_name: string | null;
  visitor_phone: string | null;
  vehicle_plate: string | null;
  house: { label: string } | null;
  approved_by: { full_name: string; avatar_url: string | null } | null;
  pass:
    | {
        visitor_name: string;
        visitor_phone: string | null;
        vehicle_plate: string | null;
        house: { label: string } | null;
        resident: { full_name: string; avatar_url: string | null } | null;
      }
    | null;
  guard: { full_name: string; avatar_url: string | null } | null;
};

export default async function ManagerHome({
  searchParams,
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  const { profile } = await requireProfile();
  const { day } = await searchParams;

  const supabase = await createClient();
  const today = harareToday();
  const chartStart = harareDaysAgo(CHART_DAYS - 1);
  const { end: todayEnd } = harareDayRangeUtc(today);
  const { start: chartRangeStart } = harareDayRangeUtc(chartStart);

  const weekDayOptions = Array.from({ length: CHART_DAYS }, (_, i) => harareDaysAgo(CHART_DAYS - 1 - i));
  const selectedDay = day && weekDayOptions.includes(day) ? day : today;
  const { start: selectedDayStart, end: selectedDayEnd } = harareDayRangeUtc(selectedDay);

  const [{ data: weekRows }, { data: openShifts }] = await Promise.all([
    supabase
      .from("entry_log")
      .select(
        "id, result, reason, time_in, visitor_name, visitor_phone, vehicle_plate, house:houses(label), approved_by:profiles!entry_log_approved_by_fkey(full_name, avatar_url), pass:visitor_passes(visitor_name, visitor_phone, vehicle_plate, house:houses(label), resident:profiles(full_name, avatar_url)), guard:profiles!entry_log_guard_id_fkey(full_name, avatar_url)",
      )
      .eq("estate_id", profile.estate_id)
      .gte("time_in", chartRangeStart)
      .lt("time_in", todayEnd)
      .order("time_in", { ascending: false }),
    supabase
      .from("shifts")
      .select("started_at, guard:profiles(full_name, avatar_url, phone)")
      .eq("estate_id", profile.estate_id)
      .is("ended_at", null)
      .order("started_at", { ascending: true }),
  ]);

  const weekVisits = (weekRows ?? []) as unknown as VisitRow[];
  const selectedDayVisits = weekVisits.filter((v) => v.time_in >= selectedDayStart && v.time_in < selectedDayEnd);
  const allowedCount = selectedDayVisits.filter((v) => v.result === "allowed").length;
  const deniedCount = selectedDayVisits.filter((v) => v.result === "denied").length;

  const chartCounts = new Map<string, { allowed: number; denied: number }>();
  for (const visit of weekVisits) {
    const dayIso = harareDateOf(visit.time_in);
    const bucket = chartCounts.get(dayIso) ?? { allowed: 0, denied: 0 };
    if (visit.result === "allowed") bucket.allowed += 1;
    else bucket.denied += 1;
    chartCounts.set(dayIso, bucket);
  }

  const chartDays: VisitsChartDay[] = Array.from({ length: CHART_DAYS }, (_, i) => {
    const dateIso = harareDaysAgo(CHART_DAYS - 1 - i);
    const counts = chartCounts.get(dateIso) ?? { allowed: 0, denied: 0 };
    return { dateIso, label: harareWeekdayShort(dateIso), ...counts };
  });

  const onDuty = (openShifts ?? []) as unknown as {
    started_at: string;
    guard: { full_name: string; avatar_url: string | null; phone: string | null } | null;
  }[];

  const visitsToShow = selectedDayVisits.slice(0, VISITS_PREVIEW_COUNT);
  const extraVisits = selectedDayVisits.length - visitsToShow.length;
  const logsHeading = selectedDay === today ? "Logs today" : `Logs for ${harareWeekdayLong(selectedDay)}`;
  const visitsHeading = selectedDay === today ? "Today's visits" : `${harareWeekdayLong(selectedDay)}'s visits`;

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-navy">{logsHeading}</h2>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {weekDayOptions.map((dateIso) => (
              <Link
                key={dateIso}
                href={`/manager?day=${dateIso}`}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  dateIso === selectedDay ? "bg-accent text-white" : "bg-white text-navy/60 shadow-sm"
                }`}
              >
                {harareWeekdayShort(dateIso).slice(0, 2)}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="grid grid-cols-3 gap-3 lg:flex-[2]">
            <Link
              href={`/manager/log?from=${selectedDay}&to=${selectedDay}&result=allowed`}
              className="flex flex-col items-center justify-center gap-1 rounded-[20px] bg-white p-4 text-center shadow-sm transition-transform duration-100 active:scale-95"
            >
              <CheckCircle2 className="h-6 w-6 text-success" aria-hidden="true" />
              <p className="text-2xl font-bold text-success">{allowedCount}</p>
              <p className="text-xs text-navy/60">Approved</p>
            </Link>
            <Link
              href={`/manager/log?from=${selectedDay}&to=${selectedDay}&result=denied`}
              className="flex flex-col items-center justify-center gap-1 rounded-[20px] bg-white p-4 text-center shadow-sm transition-transform duration-100 active:scale-95"
            >
              <XCircle className="h-6 w-6 text-danger" aria-hidden="true" />
              <p className="text-2xl font-bold text-danger">{deniedCount}</p>
              <p className="text-xs text-navy/60">Denied</p>
            </Link>
            <Link
              href={`/manager/log?from=${selectedDay}&to=${selectedDay}`}
              className="flex flex-col items-center justify-center gap-1 rounded-[20px] bg-white p-4 text-center shadow-sm transition-transform duration-100 active:scale-95"
            >
              <ClipboardList className="h-6 w-6 text-accent" aria-hidden="true" />
              <p className="text-2xl font-bold text-navy">{selectedDayVisits.length}</p>
              <p className="text-xs text-navy/60">Total</p>
            </Link>
          </div>

          <div className="rounded-[20px] bg-white p-4 shadow-sm lg:flex-1">
          {onDuty.length === 0 ? (
            <p className="text-sm text-navy/60">No guard is currently signed in.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {onDuty.map((shift, i) => (
                <li key={i} className="flex items-center justify-between gap-2 text-sm text-navy">
                  <div className="flex items-center gap-2">
                    <Avatar
                      src={shift.guard?.avatar_url}
                      size={28}
                      fallback={<User className="h-3.5 w-3.5 text-navy/40" aria-hidden="true" />}
                    />
                    <div className="flex flex-col">
                      <span className="font-semibold">{shift.guard?.full_name ?? "Unknown guard"}</span>
                      <span className="text-xs text-navy/50">since {formatHarareClockTime(shift.started_at)}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      On duty
                    </span>
                    {shift.guard?.phone ? (
                      <a
                        href={`tel:${shift.guard.phone}`}
                        className="flex items-center gap-1.5 text-sm font-semibold text-accent"
                      >
                        <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Call
                      </a>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
          </div>
        </div>
      </div>

      <div className="rounded-[20px] bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-navy">Last 7 days</h2>
        <VisitsChart days={chartDays} />
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-navy">{visitsHeading}</h2>
        {extraVisits > 0 ? (
          <LinkButton
            href={`/manager/log?from=${selectedDay}&to=${selectedDay}`}
            variant="ghost"
            size="sm"
            fullWidth={false}
          >
            View all {selectedDayVisits.length}
          </LinkButton>
        ) : null}
      </div>

      {visitsToShow.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-navy/20 bg-white p-6 text-center">
          <p className="text-base font-semibold text-navy">
            {selectedDay === today ? "No visits yet today." : "No visits that day."}
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {visitsToShow.map((visit) => (
            <li key={visit.id} className="rounded-[20px] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <p className="text-base font-semibold text-navy">
                    Guest: {visit.pass?.visitor_name ?? visit.visitor_name ?? "Unknown code"}
                  </p>
                  <p className="flex items-center gap-1.5 text-sm text-navy/60">
                    <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {visit.pass?.house?.label ?? visit.house?.label ?? "No house"}
                  </p>
                  {(visit.pass?.visitor_phone ?? visit.visitor_phone) ? (
                    <p className="flex items-center gap-1.5 text-sm text-navy/60">
                      <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {visit.pass?.visitor_phone ?? visit.visitor_phone}
                    </p>
                  ) : null}
                  {(visit.pass?.vehicle_plate ?? visit.vehicle_plate) ? (
                    <p className="flex items-center gap-1.5 text-sm text-navy/60">
                      <Car className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {visit.pass?.vehicle_plate ?? visit.vehicle_plate}
                    </p>
                  ) : null}
                  <div className="flex items-center gap-1.5 text-xs font-medium text-navy/50">
                    <Avatar
                      src={visit.guard?.avatar_url}
                      size={16}
                      fallback={<ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    />
                    <span>
                      {visit.guard?.full_name ?? "Unknown guard"} · {formatHarareClockTime(visit.time_in)}
                    </span>
                  </div>
                </div>
                <span
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                    visit.result === "allowed" ? "bg-success text-white" : "bg-danger/10 text-danger"
                  }`}
                >
                  {visit.result === "allowed" ? "Allowed" : "Denied"}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
