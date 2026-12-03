"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { evaluatePassValidity, isVisitorBlocked, type GateReason } from "@/lib/gate-check";
import { harareIsoDow, harareNowTime, harareToday, type PassWindow } from "@/lib/time";
import { normalizePhone } from "@/lib/phone";
import { sendPushToResident } from "@/lib/push";

type PassDetails = {
  id: string;
  visitor_name: string;
  visitor_phone: string;
  vehicle_plate: string | null;
  house_label: string;
  pass_type: "one_visit" | "recurring";
  valid_from: string;
  valid_until: string;
  arrival_time_start: string;
  arrival_time_end: string;
};

export type CheckCodeResult =
  | { status: "rate_limited" }
  | { status: "denied"; reason: GateReason; window?: PassWindow }
  | { status: "valid"; pass: PassDetails };

async function requireGuard() {
  const { profile } = await requireProfile();
  if (profile.role !== "guard") {
    redirect(`/${profile.role}`);
  }
  return profile;
}

export async function checkCode(rawCode: string): Promise<CheckCodeResult> {
  const profile = await requireGuard();
  const code = rawCode.trim();

  if (!/^\d{6}$/.test(code)) {
    return { status: "denied", reason: "not_found" };
  }

  const supabase = await createClient();

  const oneMinuteAgo = new Date(Date.now() - 60_000).toISOString();
  const { count: recentAttempts } = await supabase
    .from("code_check_attempts")
    .select("id", { count: "exact", head: true })
    .eq("guard_id", profile.id)
    .gte("created_at", oneMinuteAgo);

  if ((recentAttempts ?? 0) >= 10) {
    return { status: "rate_limited" };
  }

  const { data: pass } = await supabase
    .from("visitor_passes")
    .select(
      "id, visitor_name, visitor_phone, vehicle_plate, pass_type, status, valid_from, valid_until, arrival_time_start, arrival_time_end, recurring_days, house:houses(label)",
    )
    .eq("estate_id", profile.estate_id)
    .eq("code", code)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let isBlocked = false;
  if (pass) {
    const { data: blockedRows, error: blockedError } = await supabase
      .from("blocked_list")
      .select("visitor_name, vehicle_plate")
      .eq("estate_id", profile.estate_id);
    // Fail safe: if the blocked list can't be read, treat the visitor as
    // blocked rather than silently letting a blocked visitor through.
    isBlocked = blockedError ? true : isVisitorBlocked(blockedRows ?? [], pass.visitor_name, pass.vehicle_plate);
  }

  const result = evaluatePassValidity(
    pass,
    isBlocked,
    { today: harareToday(), time: harareNowTime(), isoDow: harareIsoDow() },
  );

  if (!result.ok) {
    await supabase.from("code_check_attempts").insert({ estate_id: profile.estate_id, guard_id: profile.id });
    await supabase.from("entry_log").insert({
      estate_id: profile.estate_id,
      pass_id: pass?.id ?? null,
      guard_id: profile.id,
      result: "denied",
      reason: result.reason,
    });

    const showWindow = pass && (result.reason === "not_yet_valid" || result.reason === "expired");
    const window: PassWindow | undefined = showWindow
      ? {
          pass_type: pass.pass_type as "one_visit" | "recurring",
          valid_from: pass.valid_from,
          valid_until: pass.valid_until,
          arrival_time_start: pass.arrival_time_start,
          arrival_time_end: pass.arrival_time_end,
          recurring_days: pass.recurring_days,
        }
      : undefined;

    return { status: "denied", reason: result.reason, window };
  }

  const house = Array.isArray(pass!.house) ? pass!.house[0] : pass!.house;

  return {
    status: "valid",
    pass: {
      id: pass!.id,
      visitor_name: pass!.visitor_name,
      visitor_phone: pass!.visitor_phone,
      vehicle_plate: pass!.vehicle_plate,
      house_label: house?.label ?? "",
      pass_type: pass!.pass_type as "one_visit" | "recurring",
      valid_from: pass!.valid_from,
      valid_until: pass!.valid_until,
      arrival_time_start: pass!.arrival_time_start,
      arrival_time_end: pass!.arrival_time_end,
    },
  };
}

export type ConfirmEntryResult = { ok: true } | { ok: false; message: string };

export async function confirmEntry(passId: string, decision: "allow" | "deny"): Promise<ConfirmEntryResult> {
  const profile = await requireGuard();

  // Decision comes from the client as a plain string, so TypeScript's
  // "allow" | "deny" type doesn't actually stop anything else arriving
  // here - treat anything but exactly "deny" as an allow would wrongly
  // let through a malformed or unexpected value.
  if (decision !== "allow" && decision !== "deny") {
    return { ok: false, message: "Invalid decision." };
  }

  const supabase = await createClient();

  const { data: pass } = await supabase
    .from("visitor_passes")
    .select("id, estate_id, pass_type, status, resident_id, visitor_name")
    .eq("id", passId)
    .single();

  if (!pass) {
    return { ok: false, message: "This pass could not be found." };
  }

  const { data: estate } = await supabase.from("estates").select("name").eq("id", pass.estate_id).single();
  const estateName = estate?.name ?? "";

  if (decision === "deny") {
    const { error: logError } = await supabase.from("entry_log").insert({
      estate_id: pass.estate_id,
      pass_id: pass.id,
      guard_id: profile.id,
      result: "denied",
      reason: "Denied by guard",
    });
    if (logError) {
      return { ok: false, message: "Could not record this decision. Please try again." };
    }
    after(() =>
      sendPushToResident(pass.resident_id, {
        title: "Visitor denied",
        body: `${estateName}\n${pass.visitor_name} was not let in at the gate.`,
        url: "/resident",
      }),
    );
    return { ok: true };
  }

  if (pass.pass_type === "one_visit") {
    const { data: claimed } = await supabase
      .from("visitor_passes")
      .update({ status: "used" })
      .eq("id", pass.id)
      .eq("status", "active")
      .select("id");

    if (!claimed || claimed.length === 0) {
      return {
        ok: false,
        message: "This pass changed since you checked it (already used or cancelled). Please check the code again.",
      };
    }
  } else if (pass.status !== "active") {
    return {
      ok: false,
      message: "This pass is no longer active. Please check the code again.",
    };
  }

  const { error: logError } = await supabase.from("entry_log").insert({
    estate_id: pass.estate_id,
    pass_id: pass.id,
    guard_id: profile.id,
    result: "allowed",
  });
  if (logError) {
    return { ok: false, message: "Could not record this decision. Please try again." };
  }
  after(() =>
    sendPushToResident(pass.resident_id, {
      title: "Visitor let in",
      body: `${estateName}\n${pass.visitor_name} was let in at the gate.`,
      url: "/resident",
    }),
  );

  return { ok: true };
}

export type HouseOption = { id: string; label: string };

export async function listHouses(): Promise<HouseOption[]> {
  const profile = await requireGuard();
  const supabase = await createClient();
  const { data } = await supabase
    .from("houses")
    .select("id, label")
    .eq("estate_id", profile.estate_id)
    .order("label");
  return data ?? [];
}

export type HouseContact = { id: string; full_name: string; phone: string | null };

export async function getHouseContacts(houseId: string): Promise<HouseContact[]> {
  await requireGuard();
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, phone")
    .eq("house_id", houseId)
    .eq("role", "resident");
  return data ?? [];
}

export type ManualEntryResult = { ok: true } | { ok: false; message: string };

// Logged only after the guard has called the resident directly and the
// resident verbally approved the visitor - used when there's no code to
// check, not as a guard's own unilateral override.
export async function logManualEntry(input: {
  houseId: string;
  approvedByProfileId: string;
  visitorName: string;
  visitorPhone: string;
  vehiclePlate: string;
  decision: "allow" | "deny";
}): Promise<ManualEntryResult> {
  const profile = await requireGuard();
  const visitorName = input.visitorName.trim();
  if (!visitorName) {
    return { ok: false, message: "Enter the visitor's name." };
  }

  const rawPhone = input.visitorPhone.trim();
  if (!rawPhone) {
    return { ok: false, message: "Enter the visitor's phone number." };
  }
  const visitorPhone = normalizePhone(rawPhone);
  if (!visitorPhone) {
    return { ok: false, message: "Enter a valid phone number." };
  }

  const vehiclePlate = input.vehiclePlate.trim();
  if (!vehiclePlate) {
    return { ok: false, message: "Enter the vehicle's plate number." };
  }

  const supabase = await createClient();

  const { data: house } = await supabase
    .from("houses")
    .select("id")
    .eq("id", input.houseId)
    .eq("estate_id", profile.estate_id)
    .maybeSingle();
  if (!house) {
    return { ok: false, message: "That house could not be found." };
  }

  const { data: approver } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", input.approvedByProfileId)
    .eq("house_id", input.houseId)
    .eq("role", "resident")
    .maybeSingle();
  if (!approver) {
    return { ok: false, message: "Could not confirm that resident. Please try again." };
  }

  if (input.decision === "allow") {
    const { data: blockedRows, error: blockedError } = await supabase
      .from("blocked_list")
      .select("visitor_name, vehicle_plate")
      .eq("estate_id", profile.estate_id);
    if (blockedError || isVisitorBlocked(blockedRows ?? [], visitorName, vehiclePlate)) {
      return {
        ok: false,
        message: "This visitor is on the blocked list. Contact the estate manager before letting them in.",
      };
    }
  }

  const { error: logError } = await supabase.from("entry_log").insert({
    estate_id: profile.estate_id,
    guard_id: profile.id,
    house_id: input.houseId,
    approved_by: input.approvedByProfileId,
    visitor_name: visitorName,
    visitor_phone: visitorPhone,
    vehicle_plate: vehiclePlate,
    result: input.decision === "allow" ? "allowed" : "denied",
    reason: input.decision === "deny" ? "Turned away after a phone call with the resident" : null,
  });
  if (logError) {
    return { ok: false, message: "Could not record this decision. Please try again." };
  }

  const { data: estate } = await supabase.from("estates").select("name").eq("id", profile.estate_id).single();
  const estateName = estate?.name ?? "";

  after(() =>
    sendPushToResident(input.approvedByProfileId, {
      title: input.decision === "allow" ? "Visitor let in" : "Visitor denied",
      body: `${estateName}\n${
        input.decision === "allow"
          ? `${visitorName} was let in at the gate.`
          : `${visitorName} was not let in at the gate.`
      }`,
      url: "/resident",
    }),
  );

  return { ok: true };
}
