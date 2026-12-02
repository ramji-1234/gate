import { Home, UserPlus, Users } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { HousesSection } from "./houses-section";
import { AddResidentForm } from "./add-resident-form";
import { ResidentRow } from "./resident-row";

export default async function ResidentsPage() {
  const { profile } = await requireProfile();

  const supabase = await createClient();

  const [{ data: houses }, { data: residents }] = await Promise.all([
    supabase.from("houses").select("id, label").eq("estate_id", profile.estate_id).order("label"),
    supabase
      .from("profiles")
      .select("id, full_name, email, phone, house_id, avatar_url")
      .eq("estate_id", profile.estate_id)
      .eq("role", "resident")
      .order("full_name"),
  ]);

  const houseList = houses ?? [];
  const residentList = residents ?? [];

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <section className="flex flex-1 flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
            <Home className="h-5 w-5 text-navy/50" aria-hidden="true" />
            Houses
          </h2>
          <HousesSection houses={houseList} />
        </section>

        <section className="flex flex-1 flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
            <UserPlus className="h-5 w-5 text-navy/50" aria-hidden="true" />
            Add a resident
          </h2>
          {houseList.length === 0 ? (
            <p className="text-sm text-navy/60">Add a house above first, then you can add residents.</p>
          ) : (
            <AddResidentForm houses={houseList} />
          )}
        </section>
      </div>

      <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
        <Users className="h-5 w-5 text-navy/50" aria-hidden="true" />
        Residents
      </h2>
      {residentList.length === 0 ? (
        <p className="text-sm text-navy/60">No residents yet.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {residentList.map((resident) => (
            <ResidentRow key={resident.id} resident={resident} houses={houseList} />
          ))}
        </ul>
      )}
    </>
  );
}
