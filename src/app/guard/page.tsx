import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { GateScreen } from "./gate-screen";
import { listHouses } from "./actions";

export default async function GuardHome() {
  const { profile, estateName } = await requireProfile();

  if (profile.role !== "guard") {
    redirect(`/${profile.role}`);
  }

  const houses = await listHouses();

  return (
    <RoleShell
      badge="Guard"
      fullName={profile.full_name}
      estateName={estateName}
      avatarUrl={profile.avatar_url}
      mustChangePassword={profile.must_change_password}
    >
      <GateScreen houses={houses} />
    </RoleShell>
  );
}
