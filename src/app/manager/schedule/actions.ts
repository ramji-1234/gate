"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DUTY_SHIFT_KEYS, type DutyShiftKey } from "@/lib/duty-schedule";

async function requireManager() {
  const { profile } = await requireProfile();
  if (profile.role !== "manager") {
    redirect("/");
  }
  return profile;
}

export type ActionResult = { ok: true } | { ok: false; message: string };

const DUPLICATE_MESSAGE = "That guard is already scheduled for that shift on that date.";

function isValidShift(shift: string): shift is DutyShiftKey {
  return (DUTY_SHIFT_KEYS as string[]).includes(shift);
}

// The manager picks a guard from a live query against profiles (see
// page.tsx), so a guard hired after this feature shipped shows up here
// immediately - there's no separate, go-stale list of who can be
// scheduled. This just re-checks that the chosen id is still a real
// guard in this manager's own estate before writing anything.
async function requireEstateGuard(estateId: string, guardId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data: guard } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", guardId)
    .eq("estate_id", estateId)
    .eq("role", "guard")
    .maybeSingle();
  return Boolean(guard);
}

export type AddScheduleEntryInput = { guardId: string; dutyDate: string; shift: string };

export async function addScheduleEntry(input: AddScheduleEntryInput): Promise<ActionResult> {
  const manager = await requireManager();

  if (!input.guardId || !input.dutyDate) {
    return { ok: false, message: "Choose a guard and a date." };
  }
  if (!isValidShift(input.shift)) {
    return { ok: false, message: "Choose a shift." };
  }
  if (!(await requireEstateGuard(manager.estate_id, input.guardId))) {
    return { ok: false, message: "That guard could not be found." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("duty_schedule").insert({
    estate_id: manager.estate_id,
    guard_id: input.guardId,
    duty_date: input.dutyDate,
    shift: input.shift,
    created_by: manager.id,
  });

  if (error) {
    // 23505 = Postgres unique_violation: this guard already has an active
    // assignment for this exact date+shift.
    return { ok: false, message: error.code === "23505" ? DUPLICATE_MESSAGE : "Could not add that assignment. Please try again." };
  }

  revalidatePath("/manager/schedule");
  return { ok: true };
}

export type UpdateScheduleEntryInput = {
  guardId: string;
  dutyDate: string;
  shift: string;
  status: string;
  note: string;
};

export async function updateScheduleEntry(entryId: string, input: UpdateScheduleEntryInput): Promise<ActionResult> {
  const manager = await requireManager();

  if (!input.guardId || !input.dutyDate) {
    return { ok: false, message: "Choose a guard and a date." };
  }
  if (!isValidShift(input.shift)) {
    return { ok: false, message: "Choose a shift." };
  }
  if (input.status !== "scheduled" && input.status !== "cancelled") {
    return { ok: false, message: "Choose a status." };
  }
  if (!(await requireEstateGuard(manager.estate_id, input.guardId))) {
    return { ok: false, message: "That guard could not be found." };
  }

  const supabase = await createClient();
  const { data: updatedRows, error } = await supabase
    .from("duty_schedule")
    .update({
      guard_id: input.guardId,
      duty_date: input.dutyDate,
      shift: input.shift,
      status: input.status,
      note: input.note.trim() || null,
    })
    .eq("id", entryId)
    .eq("estate_id", manager.estate_id)
    .select("id");

  // Supabase reports no error when the update matches zero rows (e.g. the
  // entry was removed from under this edit), so an empty result has to be
  // treated as a failure too, or this would report success without having
  // changed anything.
  if (error || !updatedRows || updatedRows.length === 0) {
    return { ok: false, message: error?.code === "23505" ? DUPLICATE_MESSAGE : "Could not save changes. Please try again." };
  }

  revalidatePath("/manager/schedule");
  return { ok: true };
}

export async function removeScheduleEntry(entryId: string): Promise<ActionResult> {
  const manager = await requireManager();
  const supabase = await createClient();
  const { error } = await supabase
    .from("duty_schedule")
    .delete()
    .eq("id", entryId)
    .eq("estate_id", manager.estate_id);

  if (error) {
    return { ok: false, message: "Could not remove that assignment. Please try again." };
  }

  revalidatePath("/manager/schedule");
  return { ok: true };
}
