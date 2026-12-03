import { redirect } from "next/navigation";
import { ChevronLeft, ShieldAlert } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { LinkButton } from "@/components/link-button";
import { createClient } from "@/lib/supabase/server";
import { DUTY_SHIFTS, type DutyShiftKey } from "@/lib/duty-schedule";
import { formatHarareDateShort, harareToday, harareWeekdayLong } from "@/lib/time";

type ScheduleRow = {
  id: string;
  duty_date: string;
  shift: DutyShiftKey;
  status: "scheduled" | "cancelled";
  note: string | null;
};

export default async function GuardSchedulePage() {
  const { profile, estateName } = await requireProfile();
  if (profile.role !== "guard") {
    redirect(`/${profile.role}`);
  }

  const supabase = await createClient();
  const today = harareToday();
  const { data, error } = await supabase
    .from("duty_schedule")
    .select("id, duty_date, shift, status, note")
    .eq("guard_id", profile.id)
    .gte("duty_date", today)
    .order("duty_date", { ascending: true })
    .order("shift", { ascending: true });

  if (error) {
    console.error("duty_schedule query failed", error);
  }

  // A failed query must never be treated as "nothing scheduled" - that
  // tells the guard they're free when assignments may well exist.
  const upcoming = error ? [] : ((data ?? []) as ScheduleRow[]);

  return (
    <RoleShell
      badge="Guard"
      fullName={profile.full_name}
      estateName={estateName}
      avatarUrl={profile.avatar_url}
      mustChangePassword={profile.must_change_password}
    >
      <div className="flex flex-col gap-4">
        <h1 className="text-lg font-bold text-navy">My schedule</h1>

        {error ? (
          <div className="rounded-[20px] border border-dashed border-danger/30 bg-white p-6 text-center">
            <p className="text-base font-semibold text-danger">Couldn&apos;t load your schedule.</p>
            <p className="mt-1 text-sm text-navy/60">Refresh the page to try again.</p>
          </div>
        ) : upcoming.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-navy/20 bg-white p-6 text-center">
            <p className="text-base font-semibold text-navy">No upcoming shifts scheduled yet.</p>
            <p className="mt-1 text-sm text-navy/60">Your estate manager will add them here.</p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {upcoming.map((row) => (
              <li key={row.id} className="rounded-[20px] bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <p className="text-base font-semibold text-navy">
                      {row.duty_date === today
                        ? `Today, ${formatHarareDateShort(row.duty_date)}`
                        : `${harareWeekdayLong(row.duty_date)}, ${formatHarareDateShort(row.duty_date)}`}
                    </p>
                    <p className="text-sm text-navy/60">
                      {DUTY_SHIFTS[row.shift].label} shift · {DUTY_SHIFTS[row.shift].start}-{DUTY_SHIFTS[row.shift].end}
                    </p>
                    {row.status === "cancelled" ? (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-danger">
                        <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Cancelled{row.note ? ` - ${row.note}` : ""}
                      </p>
                    ) : row.note ? (
                      <p className="text-xs text-navy/50">{row.note}</p>
                    ) : null}
                  </div>
                  {row.status === "scheduled" ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                      On duty
                    </span>
                  ) : (
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-danger/10 px-2.5 py-1 text-xs font-semibold text-danger">
                      Cancelled
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        <LinkButton
          href="/guard"
          variant="ghost"
          size="sm"
          fullWidth={false}
          icon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
        >
          Back to gate
        </LinkButton>
      </div>
    </RoleShell>
  );
}
