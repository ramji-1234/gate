import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, AlertCircle } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { NewPassForm } from "./new-pass-form";

export default async function NewPassPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { profile } = await requireProfile();
  if (profile.role !== "resident") {
    redirect(`/${profile.role}`);
  }

  const { error } = await searchParams;

  const supabase = await createClient();
  const { data: savedVisitors } = await supabase
    .from("saved_visitors")
    .select("id, full_name, phone, vehicle_plate")
    .eq("resident_id", profile.id)
    .order("full_name");

  // Entry passes this resident could link a new exit pass to, so using the
  // exit pass can close out that guest's current visit instead of only
  // ever recording an unpaired exit.
  const { data: entryPasses } = await supabase
    .from("visitor_passes")
    .select("id, visitor_name, pass_type, valid_from, valid_until")
    .eq("resident_id", profile.id)
    .eq("pass_kind", "entry")
    .eq("status", "active")
    .order("created_at", { ascending: false });

  return (
    <main className="flex flex-1 flex-col bg-bg">
      <header className="bg-gradient-to-br from-navy to-[#0a2744] px-6 py-5 text-white">
        <div className="mx-auto flex w-full max-w-sm items-center gap-3">
          <Link
            href="/resident"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
            aria-label="Back"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <h1 className="text-xl font-bold">New visitor pass</h1>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col px-6 py-6">
        {error ? (
          <p className="mb-4 flex animate-[banner-in_0.25s_ease-out] items-start gap-2 rounded-[20px] bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : null}
        <NewPassForm savedVisitors={savedVisitors ?? []} entryPasses={entryPasses ?? []} />
      </div>
    </main>
  );
}
