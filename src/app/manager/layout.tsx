import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { ManagerNav } from "./manager-nav";

// Shared chrome for every /manager/* page: the header and the tab bar stay
// mounted across navigations instead of each page rebuilding them, which
// also means only the content below changes while a tab's data loads.
export default async function ManagerLayout({ children }: { children: ReactNode }) {
  const { profile, estateName } = await requireProfile();
  if (profile.role !== "manager") {
    redirect(`/${profile.role}`);
  }

  return (
    <RoleShell
      badge="Manager"
      fullName={profile.full_name}
      estateName={estateName}
      avatarUrl={profile.avatar_url}
      mustChangePassword={profile.must_change_password}
    >
      <ManagerNav />
      {children}
    </RoleShell>
  );
}
