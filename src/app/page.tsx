import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ toast?: string; toastType?: string }>;
}) {
  const { profile } = await requireProfile();
  const { toast, toastType } = await searchParams;

  const suffix = toast && toastType ? `?toast=${encodeURIComponent(toast)}&toastType=${toastType}` : "";
  redirect(`/${profile.role}${suffix}`);
}
