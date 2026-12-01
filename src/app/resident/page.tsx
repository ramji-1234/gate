import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";

export default async function ResidentHome() {
  const { profile, estateName } = await requireProfile();

  if (profile.role !== "resident") {
    redirect(`/${profile.role}`);
  }

  return (
    <RoleShell badge="Resident" fullName={profile.full_name} estateName={estateName}>
      <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-6 text-center">
        <p className="text-base font-semibold text-navy">
          Your upcoming visitors will appear here.
        </p>
        <p className="mt-2 text-sm text-navy/60">
          Coming in the next milestone: create a visitor pass, get a code and QR,
          and send it on WhatsApp.
        </p>
      </div>
    </RoleShell>
  );
}
