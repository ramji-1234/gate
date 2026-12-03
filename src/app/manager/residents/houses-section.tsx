"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { addHouse, deleteHouse } from "./actions";
import { Button } from "@/components/button";
import { useToast } from "@/components/toast-provider";

type House = { id: string; label: string };

const inputClass = "h-12 rounded-[20px] border border-navy/15 bg-white px-3 text-base text-navy";

export function HousesSection({ houses }: { houses: House[] }) {
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const typed = label;
    startTransition(async () => {
      const res = await addHouse(typed);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setError(null);
      setLabel("");
      showToast("success", `${typed.trim()} added`);
      router.refresh();
    });
  }

  function remove(houseId: string, houseLabel: string) {
    startTransition(async () => {
      const res = await deleteHouse(houseId);
      if (!res.ok) {
        showToast("error", res.message);
        return;
      }
      showToast("success", `${houseLabel} removed`);
      router.refresh();
    });
  }

  return (
    <>
      {houses.length === 0 ? (
        <p className="text-sm text-navy/60">No houses yet.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {houses.map((house) => (
            <li key={house.id} className="flex items-center gap-2 rounded-full bg-bg px-3 py-2 text-sm text-navy">
              {house.label}
              <button
                type="button"
                disabled={pending}
                onClick={() => remove(house.id, house.label)}
                aria-label={`Delete ${house.label}`}
                className="flex h-5 w-5 items-center justify-center rounded-full text-danger disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {error ? <p className="text-sm font-medium text-danger">{error}</p> : null}
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g. 6 Protea Road"
          required
          className={`flex-1 ${inputClass}`}
        />
        <Button
          type="submit"
          variant="secondary"
          fullWidth={false}
          className="w-12 px-0"
          aria-label="Add house"
          icon={<Plus className="h-5 w-5" aria-hidden="true" />}
          loading={pending}
        >
          <span className="sr-only">Add house</span>
        </Button>
      </form>
    </>
  );
}
