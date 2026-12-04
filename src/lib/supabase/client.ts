import { createBrowserClient } from "@supabase/ssr";

// Use this inside Client Components that need a live Supabase connection,
// such as a Realtime subscription. createClient() in server.ts only works
// in Server Components, Server Actions, and Route Handlers.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
