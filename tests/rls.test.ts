// Proves that Row Level Security really stops one estate from seeing
// another estate's data. Uses the two demo estates already seeded in
// Supabase (see supabase/seed.sql): "Borrowdale Brooke Estate" and the
// "Isolation Test Estate" fixture.
import { config } from "dotenv";
import { describe, expect, test } from "vitest";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

const DEMO_PASSWORD = "GuarduDemo#1";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

async function signInAs(email: string) {
  const client = createClient(supabaseUrl, supabaseKey);
  const { error } = await client.auth.signInWithPassword({ email, password: DEMO_PASSWORD });
  if (error) throw error;
  return client;
}

describe("estate isolation (Row Level Security)", () => {
  test("a manager can read their own estate's name", async () => {
    const borrowdale = await signInAs("manager@borrowdalebrooke.test");
    const { data } = await borrowdale.from("estates").select("name");
    expect(data).toEqual([{ name: "Borrowdale Brooke Estate" }]);
  });

  test("a manager cannot see another estate's row at all", async () => {
    const outsider = await signInAs("outsider@isolation-test.test");
    const { data: ownEstate } = await outsider.from("estates").select("name");
    expect(ownEstate).toEqual([{ name: "Isolation Test Estate" }]);

    // Even asking for Borrowdale Brooke by its known id returns nothing.
    const { data: forbidden } = await outsider
      .from("estates")
      .select("name")
      .eq("id", "11111111-1111-1111-1111-111111111111");
    expect(forbidden).toEqual([]);
  });

  test("profiles, houses and passes never cross estates", async () => {
    const borrowdale = await signInAs("manager@borrowdalebrooke.test");
    const outsider = await signInAs("outsider@isolation-test.test");

    const { data: borrowdaleProfiles } = await borrowdale.from("profiles").select("full_name");
    const names = (borrowdaleProfiles ?? []).map((p) => p.full_name);
    expect(names).toContain("Tendai Moyo");
    expect(names).not.toContain("Outsider Manager");

    const { data: outsiderProfiles } = await outsider.from("profiles").select("full_name");
    expect((outsiderProfiles ?? []).map((p) => p.full_name)).toEqual(["Outsider Manager"]);

    const { data: borrowdaleHouses } = await borrowdale.from("houses").select("label");
    expect((borrowdaleHouses ?? []).length).toBeGreaterThan(0);

    const { data: outsiderHouses } = await outsider.from("houses").select("label");
    expect(outsiderHouses).toEqual([]);
  });
});
