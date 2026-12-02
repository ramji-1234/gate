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

export async function addBlocked(formData: FormData) {
  const manager = await requireManager();

  const visitorName = String(formData.get("visitor_name") ?? "").trim() || null;
  const vehiclePlate = String(formData.get("vehicle_plate") ?? "").trim() || null;
  const reason = String(formData.get("reason") ?? "").trim() || null;

  if (!visitorName && !vehiclePlate) {
    redirect(`/manager/blocked?error=${encodeURIComponent("Enter a name or a vehicle plate.")}`);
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
    redirect(`/manager/blocked?error=${encodeURIComponent("Could not add that entry. Please try again.")}`);
  }

  revalidatePath("/manager/blocked");
}

export async function removeBlocked(entryId: string) {
  const manager = await requireManager();
  const supabase = await createClient();
  await supabase.from("blocked_list").delete().eq("id", entryId).eq("estate_id", manager.estate_id);
  revalidatePath("/manager/blocked");
}
