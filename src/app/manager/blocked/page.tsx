import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { createClient } from "@/lib/supabase/server";
import { ManagerNav } from "../manager-nav";
import { addBlocked, removeBlocked } from "./actions";

const inputClass = "h-12 rounded-xl border border-navy/15 bg-white px-3 text-base text-navy";

export default async function BlockedPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { profile, estateName } = await requireProfile();
  if (profile.role !== "manager") {
    redirect(`/${profile.role}`);
  }

  const { error } = await searchParams;
  const supabase = await createClient();
  const { data: blocked } = await supabase
    .from("blocked_list")
    .select("id, visitor_name, vehicle_plate, reason, created_at")
    .eq("estate_id", profile.estate_id)
    .order("created_at", { ascending: false });

  const blockedList = blocked ?? [];

  return (
    <RoleShell badge="Manager" fullName={profile.full_name} estateName={estateName}>
      <ManagerNav />

      {error ? (
        <p className="rounded-lg bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>
      ) : null}

      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-navy">Block a visitor</h2>
        <p className="text-sm text-navy/60">
          Enter a name, a vehicle plate, or both. A visitor is blocked at the gate if either matches,
          even with a valid code.
        </p>
        <form action={addBlocked} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Visitor name</span>
            <input name="visitor_name" className={inputClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Vehicle plate</span>
            <input name="vehicle_plate" className={inputClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Reason (optional)</span>
            <input name="reason" className={inputClass} />
          </label>
          <button type="submit" className="h-12 rounded-xl bg-danger text-base font-semibold text-white">
            Block
          </button>
        </form>
      </section>

      <h2 className="text-lg font-bold text-navy">Blocked list</h2>
      {blockedList.length === 0 ? (
        <p className="text-sm text-navy/60">No one is blocked.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {blockedList.map((entry) => (
            <li key={entry.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  {entry.visitor_name ? (
                    <p className="text-base font-semibold text-navy">{entry.visitor_name}</p>
                  ) : null}
                  {entry.vehicle_plate ? <p className="text-sm text-navy/60">Plate: {entry.vehicle_plate}</p> : null}
                  {entry.reason ? <p className="text-sm text-navy/60">{entry.reason}</p> : null}
                </div>
                <form action={removeBlocked.bind(null, entry.id)}>
                  <button type="submit" className="text-sm font-semibold text-danger">
                    Remove
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </RoleShell>
  );
}
