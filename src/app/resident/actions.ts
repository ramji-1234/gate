"use server";

import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { withToast } from "@/lib/toast-redirect";
import { harareToday } from "@/lib/time";
import { generatePassCode } from "@/lib/pass-code";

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

export type GenerateExitCodeResult = { ok: true; code: string } | { ok: false; message: string };

// Lets a resident generate a one-time code for a guard to check at the gate
// when a visitor who has already arrived (an "allowed" entry_log row) is
// ready to leave. Idempotent: calling this again for a visit that already
// has a code just returns that same code instead of generating a new one.
export async function generateExitCode(entryLogId: string): Promise<GenerateExitCodeResult> {
  const { profile } = await requireProfile();
  if (profile.role !== "resident") {
    redirect("/");
  }

  const supabase = await createClient();

  const { data: visit } = await supabase
    .from("entry_log")
    .select("id, result, exit_code, exit_confirmed_at")
    .eq("id", entryLogId)
    .maybeSingle();

  if (!visit) {
    return { ok: false, message: "This visit could not be found." };
  }
  if (visit.exit_code) {
    return { ok: true, code: visit.exit_code };
  }
  if (visit.result !== "allowed" || visit.exit_confirmed_at) {
    return { ok: false, message: "This visit has already ended." };
  }

  for (let attempt = 0; attempt < 10; attempt++) {
    const code = generatePassCode();
    const { data: updated, error } = await supabase
      .from("entry_log")
      .update({ exit_code: code, exit_code_generated_at: new Date().toISOString() })
      .eq("id", entryLogId)
      .is("exit_code", null)
      .select("id");

    if (!error && updated && updated.length > 0) {
      return { ok: true, code };
    }

    if (error && (error as { code?: string }).code !== "23505") {
      return { ok: false, message: "Something went wrong. Please try again." };
    }

    if (!error && (!updated || updated.length === 0)) {
      // A concurrent request (e.g. a double-tap) already generated a code
      // for this visit - fetch and return it instead of retrying a
      // precondition that will never be true again.
      const { data: fresh } = await supabase.from("entry_log").select("exit_code").eq("id", entryLogId).maybeSingle();
      return fresh?.exit_code
        ? { ok: true, code: fresh.exit_code }
        : { ok: false, message: "Something went wrong. Please try again." };
    }
    // error.code === "23505": this code collided with another estate-wide
    // pending exit code - loop and try a fresh one.
  }

  return { ok: false, message: "Could not generate a unique code. Please try again." };
}
