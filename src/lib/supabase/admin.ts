import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// This client uses the Supabase "service role" secret key, which bypasses
// Row Level Security entirely. Only ever import this from server actions,
// never from a client component, and always check (in code, since RLS
// will not help you here) that whatever row you touch belongs to the
// calling manager's own estate before you touch it.
export function createAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set. Add it to .env.local (and to your Vercel project's environment variables) to add or remove residents and guards.",
    );
  }

  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
