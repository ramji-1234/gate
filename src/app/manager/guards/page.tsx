import { AlertCircle, Shield, UserPlus } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/button";
import { addGuard } from "./actions";
import { GuardRow } from "./guard-row";
import { formatHarareClockTime } from "@/lib/time";

const inputClass = "h-12 rounded-[20px] border border-navy/15 bg-white px-3 text-base text-navy";

export default async function GuardsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { profile } = await requireProfile();

  const { error } = await searchParams;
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
      {error ? (
        <p className="flex animate-[banner-in_0.25s_ease-out] items-start gap-2 rounded-[20px] bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}

      <section className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <UserPlus className="h-5 w-5 text-navy/50" aria-hidden="true" />
          Add a guard
        </h2>
        <form action={addGuard} className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Name</span>
            <input name="full_name" required className={inputClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Email (their login)</span>
            <input name="email" type="email" required className={inputClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Initial password</span>
            <input name="password" type="text" minLength={8} required className={inputClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Phone (optional)</span>
            <input name="phone" placeholder="077 123 4567" className={inputClass} />
          </label>
          <Button type="submit" loadingText="Adding guard..." className="lg:col-span-2">
            Add guard
          </Button>
        </form>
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
