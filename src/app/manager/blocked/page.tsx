import { redirect } from "next/navigation";
import { AlertCircle, Ban, Car, User } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/button";
import { SubmitTextButton } from "@/components/submit-text-button";
import { ManagerNav } from "../manager-nav";
import { addBlocked, removeBlocked } from "./actions";

const inputClass = "h-12 rounded-[20px] border border-navy/15 bg-white px-3 text-base text-navy";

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
        <p className="flex animate-[banner-in_0.25s_ease-out] items-start gap-2 rounded-[20px] bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}

      <section className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <Ban className="h-5 w-5 text-danger" aria-hidden="true" />
          Block a visitor
        </h2>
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
          <Button type="submit" variant="danger" icon={<Ban className="h-5 w-5" aria-hidden="true" />}>
            Block
          </Button>
        </form>
      </section>

      <h2 className="text-lg font-bold text-navy">Blocked list</h2>
      {blockedList.length === 0 ? (
        <p className="text-sm text-navy/60">No one is blocked.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {blockedList.map((entry) => (
            <li key={entry.id} className="rounded-[20px] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  {entry.visitor_name ? (
                    <p className="flex items-center gap-1.5 text-base font-semibold text-navy">
                      <User className="h-4 w-4 shrink-0 text-navy/50" aria-hidden="true" />
                      {entry.visitor_name}
                    </p>
                  ) : null}
                  {entry.vehicle_plate ? (
                    <p className="flex items-center gap-1.5 text-sm text-navy/60">
                      <Car className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {entry.vehicle_plate}
                    </p>
                  ) : null}
                  {entry.reason ? <p className="text-sm text-navy/60">{entry.reason}</p> : null}
                </div>
                <form action={removeBlocked.bind(null, entry.id)}>
                  <SubmitTextButton className="text-sm font-semibold text-danger active:opacity-70">
                    Remove
                  </SubmitTextButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </RoleShell>
  );
}
