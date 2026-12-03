import Link from "next/link";
import { cookies } from "next/headers";
import { AlertCircle, Building2, ChevronDown, Lock, Mail } from "lucide-react";
import { signIn } from "./actions";
import { Button } from "@/components/button";
import { createClient } from "@/lib/supabase/server";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  // The isolation-test fixture (see tests/rls.test.ts and supabase/seed.sql)
  // is a real estate row so the RLS test can sign in to it, but it should
  // never show up as a choice for an actual person signing in.
  const ISOLATION_TEST_ESTATE_ID = "99999999-1111-1111-1111-111111111111";

  const supabase = await createClient();
  const { data: estates } = await supabase.from("estates").select("id, name").order("name");
  const estateList = (estates ?? []).filter((e) => e.id !== ISOLATION_TEST_ESTATE_ID);

  const cookieStore = await cookies();
  const rememberedEstateId = cookieStore.get("selected_estate")?.value;
  const defaultEstateId = estateList.some((e) => e.id === rememberedEstateId)
    ? rememberedEstateId
    : (estateList[0]?.id ?? "");

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-bg px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={64} height={64} className="mb-4" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wordmark.png" alt="Vaultex" width={220} height={82} className="mb-2" />
          <p className="mt-2 text-base text-navy/70">Sign in to manage estate visitor access.</p>
        </div>

        <form action={signIn} className="flex flex-col gap-4">
          {error ? (
            <p className="flex animate-[banner-in_0.25s_ease-out] items-start gap-2 rounded-[20px] bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          ) : null}

          {estateList.length > 0 ? (
            <label className="flex flex-col gap-1">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
                <Building2 className="h-4 w-4 text-navy/50" aria-hidden="true" />
                Estate
              </span>
              <div className="relative">
                <select
                  name="estate_id"
                  required
                  defaultValue={defaultEstateId}
                  className="h-14 w-full appearance-none rounded-[20px] border border-navy/15 bg-white px-4 pr-11 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
                >
                  {estateList.map((estate) => (
                    <option key={estate.id} value={estate.id}>
                      {estate.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/50"
                  aria-hidden="true"
                />
              </div>
            </label>
          ) : null}

          <label className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <Mail className="h-4 w-4 text-navy/50" aria-hidden="true" />
              Email
            </span>
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              className="h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <Lock className="h-4 w-4 text-navy/50" aria-hidden="true" />
              Password
            </span>
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              className="h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
            />
          </label>

          <Link href="/login/forgot-password" className="-mt-2 self-end text-sm font-semibold text-accent">
            Forgot password?
          </Link>

          <Button
            type="submit"
            size="lg"
            className="mt-2"
            loadingMessages={["Signing in...", "Checking your details...", "Almost there..."]}
          >
            Sign in
          </Button>
        </form>
      </div>
    </main>
  );
}
