"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/phone";
import { createPerson, friendlyAdminError, removePerson, validateCreatePersonInput } from "@/lib/manager-people";
import { withToast } from "@/lib/toast-redirect";

async function requireManager() {
  const { profile } = await requireProfile();
  if (profile.role !== "manager") {
    redirect("/");
  }
  return profile;
}

export async function addHouse(formData: FormData) {
  const manager = await requireManager();
  const label = String(formData.get("label") ?? "").trim();

  if (!label) {
    redirect(`/manager/residents?error=${encodeURIComponent("Enter a house name.")}`);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("houses").insert({ estate_id: manager.estate_id, label });

  if (error) {
    const message = error.code === "23505" ? "A house with that name already exists." : "Could not add that house.";
    redirect(`/manager/residents?error=${encodeURIComponent(message)}`);
  }

  redirect(withToast("/manager/residents", "success", `${label} added`));
}

export async function deleteHouse(houseId: string, houseLabel: string) {
  const manager = await requireManager();
  const supabase = await createClient();
  const { error } = await supabase.from("houses").delete().eq("id", houseId).eq("estate_id", manager.estate_id);

  if (error) {
    redirect(
      `/manager/residents?error=${encodeURIComponent("Reassign or remove residents from this house before deleting it.")}`,
    );
  }

  redirect(withToast("/manager/residents", "success", `${houseLabel} removed`));
}

export async function addResident(formData: FormData) {
  const manager = await requireManager();

  const input = {
    role: "resident" as const,
    fullName: String(formData.get("full_name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
    phone: String(formData.get("phone") ?? "").trim(),
    houseId: String(formData.get("house_id") ?? "") || null,
  };

  const errors = validateCreatePersonInput(input);
  if (errors.length > 0) {
    redirect(`/manager/residents?error=${encodeURIComponent(errors.join(" "))}`);
  }

  let result;
  try {
    result = await createPerson(manager.estate_id, input);
  } catch (err) {
    redirect(`/manager/residents?error=${encodeURIComponent(friendlyAdminError(err))}`);
  }

  if (!result.ok) {
    redirect(`/manager/residents?error=${encodeURIComponent(result.message)}`);
  }

  redirect(withToast("/manager/residents", "success", `${input.fullName} added as a resident`));
}

export async function updateResident(profileId: string, formData: FormData) {
  const manager = await requireManager();

  const fullName = String(formData.get("full_name") ?? "").trim();
  const rawPhone = String(formData.get("phone") ?? "").trim();
  const houseId = String(formData.get("house_id") ?? "");

  const errors: string[] = [];
  if (!fullName) errors.push("Enter the resident's name.");
  if (!houseId) errors.push("Choose a house.");
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  if (rawPhone && !phone) errors.push("Enter a valid phone number.");

  if (errors.length > 0) {
    redirect(`/manager/residents?error=${encodeURIComponent(errors.join(" "))}`);
  }

  const supabase = await createClient();
  await supabase
    .from("profiles")
    .update({ full_name: fullName, phone, house_id: houseId })
    .eq("id", profileId)
    .eq("estate_id", manager.estate_id)
    .eq("role", "resident");

  revalidatePath("/manager/residents");
}

export async function removeResident(profileId: string) {
  const manager = await requireManager();

  let result;
  try {
    result = await removePerson(profileId, manager.estate_id, "resident");
  } catch (err) {
    redirect(`/manager/residents?error=${encodeURIComponent(friendlyAdminError(err))}`);
  }

  if (!result.ok) {
    redirect(`/manager/residents?error=${encodeURIComponent(result.message)}`);
  }

  revalidatePath("/manager/residents");
}
