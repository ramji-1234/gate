"use server";

import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { withToast } from "@/lib/toast-redirect";
import { harareToday } from "@/lib/time";

export async function updateArrivalWindow(
  passId: string,
  input: { arrivalStart: string; arrivalEnd: string },
): Promise<{ ok: boolean; message?: string }> {
  const { profile } = await requireProfile();
  if (profile.role !== "resident") {
    redirect("/");
  }

  if (!input.arrivalStart || !input.arrivalEnd) {
    return { ok: false, message: "Enter an arrival window." };
  }
  if (input.arrivalStart >= input.arrivalEnd) {
    return { ok: false, message: "The arrival window must end after it starts." };
  }

  const supabase = await createClient();
  const { data: pass } = await supabase
    .from("visitor_passes")
    .select("id, status, valid_until")
    .eq("id", passId)
    .eq("resident_id", profile.id)
    .single();

  if (!pass || pass.status !== "active" || pass.valid_until < harareToday()) {
    return { ok: false, message: "This pass can no longer be edited." };
  }

  const { data: updatedRows, error } = await supabase
    .from("visitor_passes")
    .update({ arrival_time_start: input.arrivalStart, arrival_time_end: input.arrivalEnd })
    .eq("id", passId)
    .eq("resident_id", profile.id)
    .eq("status", "active")
    .select("id");

  // The status filter means a pass that got used/cancelled between the
  // check above and this write (e.g. a guard let the visitor in in the
  // meantime) won't match any row - and Supabase reports no error for a
  // zero-row update, so that has to be treated as a failure too, or this
  // would report success for an edit that didn't actually apply.
  if (error || !updatedRows || updatedRows.length === 0) {
    return { ok: false, message: "Something went wrong. Please try again." };
  }

  return { ok: true };
}

export async function cancelPass(passId: string) {
  const { profile } = await requireProfile();
  if (profile.role !== "resident") {
    redirect("/");
  }

  const supabase = await createClient();
  const { data: updatedRows, error } = await supabase
    .from("visitor_passes")
    .update({ status: "cancelled" })
    .eq("id", passId)
    .eq("resident_id", profile.id)
    .eq("status", "active")
    .select("id");

  // Supabase reports no error when the update matches zero rows (the pass
  // was already used/cancelled by the time this runs), so an empty result
  // has to be treated as a failure too, or the resident would see "Pass
  // cancelled" for a pass that was never actually cancelled here.
  if (error || !updatedRows || updatedRows.length === 0) {
    redirect(withToast("/resident", "error", "Could not cancel the pass. Please try again."));
  }

  redirect(withToast("/resident", "success", "Pass cancelled"));
}
