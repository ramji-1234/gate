import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { createClient } from "@/lib/supabase/server";
import { ManagerNav } from "../manager-nav";
import { addHouse, addResident, deleteHouse } from "./actions";
import { ResidentRow } from "./resident-row";

const inputClass = "h-12 rounded-xl border border-navy/15 bg-white px-3 text-base text-navy";

export default async function ResidentsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { profile, estateName } = await requireProfile();
  if (profile.role !== "manager") {
    redirect(`/${profile.role}`);
  }

  const { error } = await searchParams;
  const supabase = await createClient();

  const [{ data: houses }, { data: residents }] = await Promise.all([
    supabase.from("houses").select("id, label").eq("estate_id", profile.estate_id).order("label"),
    supabase
      .from("profiles")
      .select("id, full_name, email, phone, house_id")
      .eq("estate_id", profile.estate_id)
      .eq("role", "resident")
      .order("full_name"),
  ]);

  const houseList = houses ?? [];
  const residentList = residents ?? [];

  return (
    <RoleShell badge="Manager" fullName={profile.full_name} estateName={estateName}>
      <ManagerNav />

      {error ? (
        <p className="rounded-lg bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>
      ) : null}

      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-navy">Houses</h2>
        {houseList.length === 0 ? (
          <p className="text-sm text-navy/60">No houses yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {houseList.map((house) => (
              <li key={house.id} className="flex items-center gap-2 rounded-full bg-bg px-3 py-2 text-sm text-navy">
                {house.label}
                <form action={deleteHouse.bind(null, house.id)}>
                  <button type="submit" className="font-bold text-danger" aria-label={`Delete ${house.label}`}>
                    &times;
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={addHouse} className="flex gap-2">
          <input name="label" placeholder="e.g. 6 Protea Road" required className={`flex-1 ${inputClass}`} />
          <button type="submit" className="h-12 rounded-xl bg-navy px-4 text-sm font-semibold text-white">
            Add house
          </button>
        </form>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-navy">Add a resident</h2>
        {houseList.length === 0 ? (
          <p className="text-sm text-navy/60">Add a house above first, then you can add residents.</p>
        ) : (
          <form action={addResident} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-navy">Name</span>
              <input name="full_name" required className={inputClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-navy">Email (their login)</span>
              <input name="email" type="email" required className={inputClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-navy">Initial password</span>
              <input name="password" type="text" minLength={8} required className={inputClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-navy">Phone (optional)</span>
              <input name="phone" placeholder="077 123 4567" className={inputClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-navy">House</span>
              <select name="house_id" required defaultValue="" className={inputClass}>
                <option value="" disabled>
                  Choose a house
                </option>
                {houseList.map((house) => (
                  <option key={house.id} value={house.id}>
                    {house.label}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="h-12 rounded-xl bg-accent text-base font-semibold text-white">
              Add resident
            </button>
          </form>
        )}
      </section>

      <h2 className="text-lg font-bold text-navy">Residents</h2>
      {residentList.length === 0 ? (
        <p className="text-sm text-navy/60">No residents yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {residentList.map((resident) => (
            <ResidentRow key={resident.id} resident={resident} houses={houseList} />
          ))}
        </ul>
      )}
    </RoleShell>
  );
}
