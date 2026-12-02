"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban } from "lucide-react";
import { addBlocked } from "./actions";
import { Button } from "@/components/button";
import { useToast } from "@/components/toast-provider";

const inputClass = "h-12 rounded-[20px] border border-navy/15 bg-white px-3 text-base text-navy";

export function AddBlockedForm() {
  const [visitorName, setVisitorName] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await addBlocked({ visitorName, vehiclePlate, reason });
      if (!res.ok) {
        setFormError(res.message);
        return;
      }
      setFormError(null);
      showToast("success", `${visitorName || vehiclePlate} blocked`);
      setVisitorName("");
      setVehiclePlate("");
      setReason("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-3 lg:grid-cols-3">
      {formError ? <p className="text-sm font-medium text-danger lg:col-span-3">{formError}</p> : null}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Visitor name</span>
        <input value={visitorName} onChange={(e) => setVisitorName(e.target.value)} className={inputClass} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Vehicle plate</span>
        <input value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} className={inputClass} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Reason (optional)</span>
        <input value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} />
      </label>
      <Button
        type="submit"
        variant="danger"
        icon={<Ban className="h-5 w-5" aria-hidden="true" />}
        className="lg:col-span-3 lg:w-auto lg:min-w-[200px] lg:justify-self-start"
        loading={pending}
      >
        Block
      </Button>
    </form>
  );
}
