import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";

export default async function ManagerHome() {
  const { profile, estateName } = await requireProfile();

  if (profile.role !== "manager") {
    redirect(`/${profile.role}`);
  }

  return (
    <RoleShell badge="Manager" fullName={profile.full_name} estateName={estateName}>
      <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-6 text-center">
        <p className="text-base font-semibold text-navy">
          Your estate dashboard will appear here.
        </p>
        <p className="mt-2 text-sm text-navy/60">
          Coming in a later milestone: today&apos;s visits, the full log, residents,
          guards, and the blocked list.
        </p>
      </div>
    </RoleShell>
  );
}
