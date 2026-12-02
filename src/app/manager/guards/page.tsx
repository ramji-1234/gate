import { Shield, UserPlus } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AddGuardForm } from "./add-guard-form";
import { GuardRow } from "./guard-row";
import { formatHarareClockTime } from "@/lib/time";

export default async function GuardsPage() {
  const { profile } = await requireProfile();

  const supabase = await createClient();
  const [{ data: guards }, { data: openShifts }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, phone, avatar_url")
      .eq("estate_id", profile.estate_id)
      .eq("role", "guard")
      .order("full_name"),
    supabase.from("shifts").select("guard_id, started_at").eq("estate_id", profile.estate_id).is("ended_at", null),
  ]);

  const guardList = guards ?? [];
  const onDutySince = new Map((openShifts ?? []).map((s) => [s.guard_id, formatHarareClockTime(s.started_at)]));

  return (
    <>
      <section className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <UserPlus className="h-5 w-5 text-navy/50" aria-hidden="true" />
          Add a guard
        </h2>
        <AddGuardForm />
      </section>

      <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
        <Shield className="h-5 w-5 text-navy/50" aria-hidden="true" />
        Guards
      </h2>
      {guardList.length === 0 ? (
        <p className="text-sm text-navy/60">No guards yet.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {guardList.map((guard) => (
            <GuardRow key={guard.id} guard={guard} onDutySince={onDutySince.get(guard.id)} />
          ))}
        </ul>
      )}
    </>
  );
}
