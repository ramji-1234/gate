import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";

export default async function GuardHome() {
  const { profile, estateName } = await requireProfile();

  if (profile.role !== "guard") {
    redirect(`/${profile.role}`);
  }

  return (
    <RoleShell badge="Guard" fullName={profile.full_name} estateName={estateName}>
      <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-6 text-center">
        <p className="text-base font-semibold text-navy">
          The gate code checker will appear here.
        </p>
        <p className="mt-2 text-sm text-navy/60">
          Coming in the next milestone: type or scan a visitor&apos;s code and see
          an approve or deny result.
        </p>
      </div>
    </RoleShell>
  );
}
