import { Ban, Car, User } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AddBlockedForm } from "./add-blocked-form";
import { RemoveBlockedButton } from "./remove-blocked-button";

export default async function BlockedPage() {
  const { profile } = await requireProfile();

  const supabase = await createClient();
  const { data: blocked } = await supabase
    .from("blocked_list")
    .select("id, visitor_name, vehicle_plate, reason, created_at")
    .eq("estate_id", profile.estate_id)
    .order("created_at", { ascending: false });

  const blockedList = blocked ?? [];

  return (
    <>
      <section className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <Ban className="h-5 w-5 text-danger" aria-hidden="true" />
          Block a visitor
        </h2>
        <p className="text-sm text-navy/60">
          Enter a name, a vehicle plate, or both. A visitor is blocked at the gate if either matches,
          even with a valid code.
        </p>
        <AddBlockedForm />
      </section>

      <h2 className="text-lg font-bold text-navy">Blocked list</h2>
      {blockedList.length === 0 ? (
        <p className="text-sm text-navy/60">No one is blocked.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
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
                <RemoveBlockedButton entryId={entry.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
