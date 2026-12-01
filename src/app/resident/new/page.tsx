import Link from "next/link";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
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

  return (
    <main className="flex flex-1 flex-col bg-bg">
      <header className="flex items-center gap-3 bg-navy px-6 py-5 text-white">
        <Link href="/resident" className="text-2xl leading-none">
          &larr;
        </Link>
        <h1 className="text-xl font-bold">New visitor pass</h1>
      </header>

      <div className="flex flex-1 flex-col px-6 py-6">
        {error ? (
          <p className="mb-4 rounded-lg bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>
        ) : null}
        <NewPassForm />
      </div>
    </main>
  );
}
