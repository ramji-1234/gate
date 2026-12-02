import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePhone } from "@/lib/phone";

// Shared logic for the manager's "add resident" and "add guard" features,
// since both create a real login (through the service-role admin client)
// and both need the same careful cleanup if something goes wrong partway
// through.
export type PersonRole = "resident" | "guard";

export type CreatePersonInput = {
  role: PersonRole;
  fullName: string;
  email: string;
  password: string;
  phone: string;
  houseId: string | null;
};

export type CreatePersonFieldErrors = Partial<
  Record<"fullName" | "email" | "password" | "phone" | "houseId", string>
>;

export function validateCreatePersonInput(input: CreatePersonInput): CreatePersonFieldErrors {
  const errors: CreatePersonFieldErrors = {};
  if (!input.fullName) errors.fullName = "Enter the person's name.";
  if (!input.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    errors.email = "Enter a valid email address.";
  }
  if (input.password.length < 8) errors.password = "Password must be at least 8 characters.";
  if (input.role === "resident" && !input.houseId) errors.houseId = "Choose a house.";
  if (input.phone && !normalizePhone(input.phone)) errors.phone = "Enter a valid phone number (10 digits, or +263 and 9 more).";
  return errors;
}

// createPerson and removePerson throw (rather than return ok:false) only
// when the service role key itself is missing or misconfigured, since
// that is a setup problem, not something retrying will fix. Callers
// should catch that and show this friendly message instead of a crash.
export function friendlyAdminError(err: unknown): string {
  if (err instanceof Error && err.message.includes("SUPABASE_SERVICE_ROLE_KEY")) {
    return "This feature needs a Supabase service role key set up first (see the README).";
  }
  return "Something went wrong. Please try again.";
}

export type CreatePersonResult = { ok: true } | { ok: false; message: string };

export async function createPerson(estateId: string, input: CreatePersonInput): Promise<CreatePersonResult> {
  const admin = createAdminClient();

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
  });

  if (createError || !created.user) {
    // One email can only ever belong to one account - whichever house or
    // estate it was registered to first. A second attempt with the same
    // email is rejected here rather than merging or moving the account.
    const message = createError?.message?.toLowerCase().includes("already")
      ? "That email already has an account. Each person can only belong to one house and one estate."
      : (createError?.message ?? "Could not create the account.");
    return { ok: false, message };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    estate_id: estateId,
    house_id: input.role === "resident" ? input.houseId : null,
    role: input.role,
    full_name: input.fullName,
    phone: input.phone ? normalizePhone(input.phone) : null,
    email: input.email,
    must_change_password: true,
  });

  if (profileError) {
    // Roll back the orphaned login so the email is free to try again with.
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, message: "Could not create the person's profile. Please try again." };
  }

  return { ok: true };
}

export type RemovePersonResult = { ok: true } | { ok: false; message: string };

export async function removePerson(profileId: string, estateId: string, role: PersonRole): Promise<RemovePersonResult> {
  // The admin client bypasses Row Level Security entirely, so this check
  // (using the manager's own, RLS-scoped session) is what actually stops a
  // manager from removing someone outside their own estate.
  const supabase = await createClient();
  const { data: target } = await supabase
    .from("profiles")
    .select("id, estate_id")
    .eq("id", profileId)
    .eq("role", role)
    .maybeSingle();

  if (!target || target.estate_id !== estateId) {
    return { ok: false, message: "That person could not be found." };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(profileId);
  if (error) {
    return { ok: false, message: "Could not remove this account. Please try again." };
  }

  return { ok: true };
}
