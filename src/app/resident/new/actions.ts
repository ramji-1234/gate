"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { generatePassCode } from "@/lib/pass-code";
import { harareToday } from "@/lib/time";
import { withToast } from "@/lib/toast-redirect";

export async function createPass(formData: FormData) {
  const { profile } = await requireProfile();

  if (profile.role !== "resident") {
    redirect("/");
  }
  if (!profile.house_id) {
    redirect(
      `/resident?error=${encodeURIComponent("Your account has no house assigned. Contact your estate manager.")}`,
    );
  }

  const visitorName = String(formData.get("visitor_name") ?? "").trim();
  const rawPhone = String(formData.get("visitor_phone") ?? "").trim();
  const vehiclePlate = String(formData.get("vehicle_plate") ?? "").trim();
  const passType = String(formData.get("pass_type") ?? "");
  const arrivalStart = String(formData.get("arrival_time_start") ?? "");
  const arrivalEnd = String(formData.get("arrival_time_end") ?? "");
  const rememberVisitor = formData.get("remember_visitor") === "on";
  const passKindRaw = String(formData.get("pass_kind") ?? "entry");
  const passKind = passKindRaw === "exit" ? "exit" : "entry";
  const linkedPassIdRaw = String(formData.get("linked_pass_id") ?? "").trim();

  const errors: string[] = [];

  if (!visitorName) errors.push("Enter the visitor's name.");

  const visitorPhone = normalizePhone(rawPhone);
  if (!visitorPhone) {
    errors.push(
      "Enter a valid WhatsApp number, like 077 123 4567 for a Zimbabwe number, or an international number starting with +, like +27 82 123 4567.",
    );
  }

  if (passType !== "one_visit" && passType !== "recurring") {
    errors.push("Choose one visit or recurring.");
  }

  if (!arrivalStart || !arrivalEnd) {
    errors.push("Enter an arrival window.");
  } else if (arrivalStart >= arrivalEnd) {
    errors.push("The arrival window must end after it starts.");
  }

  const today = harareToday();
  let validFrom = "";
  let validUntil = "";
  let recurringDays: number[] | null = null;

  if (passType === "one_visit") {
    validFrom = String(formData.get("visit_date") ?? "");
    validUntil = validFrom;
    if (!validFrom) {
      errors.push("Choose the visit date.");
    } else if (validFrom < today) {
      errors.push("The visit date cannot be in the past.");
    }
  } else if (passType === "recurring") {
    validFrom = String(formData.get("valid_from") ?? "");
    validUntil = String(formData.get("valid_until") ?? "");
    if (!validFrom || !validUntil) {
      errors.push("Choose a start and end date.");
    } else if (validFrom < today) {
      errors.push("The start date cannot be in the past.");
    } else if (validFrom > validUntil) {
      errors.push("The end date must be after the start date.");
    }

    recurringDays = formData
      .getAll("recurring_days")
      .map((d) => Number(d))
      .filter((d) => d >= 1 && d <= 7);
    if (recurringDays.length === 0) {
      errors.push("Choose at least one day of the week.");
    }
  }

  const supabase = await createClient();

  let linkedPassId: string | null = null;
  if (passKind === "exit" && linkedPassIdRaw) {
    const { data: linked } = await supabase
      .from("visitor_passes")
      .select("id")
      .eq("id", linkedPassIdRaw)
      .eq("resident_id", profile.id)
      .eq("pass_kind", "entry")
      .eq("status", "active")
      .maybeSingle();
    if (!linked) {
      errors.push("Choose one of your own active entry codes to link this exit code to, or leave it unlinked.");
    } else {
      linkedPassId = linked.id;
    }
  }

  if (errors.length > 0) {
    redirect(`/resident/new?error=${encodeURIComponent(errors.join(" "))}`);
  }

  for (let attempt = 0; attempt < 10; attempt++) {
    const code = generatePassCode();
    const { data, error } = await supabase
      .from("visitor_passes")
      .insert({
        estate_id: profile.estate_id,
        house_id: profile.house_id,
        resident_id: profile.id,
        code,
        visitor_name: visitorName,
        visitor_phone: visitorPhone,
        vehicle_plate: vehiclePlate || null,
        pass_type: passType,
        valid_from: validFrom,
        valid_until: validUntil,
        arrival_time_start: arrivalStart,
        arrival_time_end: arrivalEnd,
        recurring_days: recurringDays,
        pass_kind: passKind,
        linked_pass_id: linkedPassId,
      })
      .select("id")
      .single();

    if (!error && data) {
      if (rememberVisitor) {
        await supabase
          .from("saved_visitors")
          .upsert(
            {
              estate_id: profile.estate_id,
              resident_id: profile.id,
              full_name: visitorName,
              phone: visitorPhone,
              vehicle_plate: vehiclePlate || null,
            },
            { onConflict: "resident_id,full_name" },
          );
      }
      redirect(
        withToast(`/resident/passes/${data.id}`, "success", passKind === "exit" ? "Exit code created" : "Pass created"),
      );
    }

    // 23505 = Postgres unique_violation: another active pass in this
    // estate already has this code, try again with a different one.
    if (error && error.code !== "23505") {
      redirect(
        `/resident/new?error=${encodeURIComponent("Something went wrong creating the pass. Please try again.")}`,
      );
    }
  }

  redirect(`/resident/new?error=${encodeURIComponent("Could not create a unique code, please try again.")}`);
}

export async function deleteSavedVisitor(savedVisitorId: string) {
  const { profile } = await requireProfile();
  if (profile.role !== "resident") {
    redirect("/");
  }

  const supabase = await createClient();
  await supabase.from("saved_visitors").delete().eq("id", savedVisitorId).eq("resident_id", profile.id);
}
