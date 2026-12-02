"use server";

import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { withToast } from "@/lib/toast-redirect";

export async function cancelPass(passId: string) {
  const { profile } = await requireProfile();
  if (profile.role !== "resident") {
    redirect("/");
  }

  const supabase = await createClient();
  await supabase
    .from("visitor_passes")
    .update({ status: "cancelled" })
    .eq("id", passId)
    .eq("resident_id", profile.id);

  redirect(withToast("/resident", "success", "Pass cancelled"));
}

// Swiping away a gate-approval card only hides it from this resident's own
// home screen - it stays in the manager log and the guard's shift log
// exactly as before.
export async function dismissGateApproval(entryId: string) {
  const { profile } = await requireProfile();
  if (profile.role !== "resident") {
    redirect("/");
  }

  const supabase = await createClient();
  await supabase
    .from("entry_log")
    .update({ resident_dismissed: true })
    .eq("id", entryId)
    .eq("approved_by", profile.id);
}
