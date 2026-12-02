import { createClient } from "@/lib/supabase/server";

// Called right after a guard signs in. Closes any shift they left open
// (e.g. they closed the app without signing out last time) and starts a
// fresh one, so "on duty right now" on the manager dashboard always
// reflects a guard's latest sign-in rather than piling up stale rows.
export async function openGuardShift(estateId: string, guardId: string) {
  const supabase = await createClient();
  await supabase.from("shifts").update({ ended_at: new Date().toISOString() }).eq("guard_id", guardId).is("ended_at", null);
  await supabase.from("shifts").insert({ estate_id: estateId, guard_id: guardId });
}

// Called right before a guard signs out. Closes their open shift, if any.
export async function closeGuardShift(guardId: string) {
  const supabase = await createClient();
  await supabase.from("shifts").update({ ended_at: new Date().toISOString() }).eq("guard_id", guardId).is("ended_at", null);
}
