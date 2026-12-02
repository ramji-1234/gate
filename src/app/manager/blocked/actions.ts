"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

async function requireManager() {
  const { profile } = await requireProfile();
  if (profile.role !== "manager") {
    redirect("/");
  }
  return profile;
}

export type ActionResult = { ok: true } | { ok: false; message: string };

export type AddBlockedInput = { visitorName: string; vehiclePlate: string; reason: string };

export async function addBlocked(input: AddBlockedInput): Promise<ActionResult> {
  const manager = await requireManager();

  const visitorName = input.visitorName.trim() || null;
  const vehiclePlate = input.vehiclePlate.trim() || null;
  const reason = input.reason.trim() || null;

  if (!visitorName && !vehiclePlate) {
    return { ok: false, message: "Enter a name or a vehicle plate." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("blocked_list").insert({
    estate_id: manager.estate_id,
    visitor_name: visitorName,
    vehicle_plate: vehiclePlate,
    reason,
    created_by: manager.id,
  });

  if (error) {
    return { ok: false, message: "Could not add that entry. Please try again." };
  }

  revalidatePath("/manager/blocked");
  return { ok: true };
}

export async function removeBlocked(entryId: string): Promise<ActionResult> {
  const manager = await requireManager();
  const supabase = await createClient();
  const { error } = await supabase.from("blocked_list").delete().eq("id", entryId).eq("estate_id", manager.estate_id);

  if (error) {
    return { ok: false, message: "Could not remove that entry. Please try again." };
  }

  revalidatePath("/manager/blocked");
  return { ok: true };
}
