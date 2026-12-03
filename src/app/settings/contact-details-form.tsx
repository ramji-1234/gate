"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateContactInfo } from "./actions";
import { Button } from "@/components/button";
import { useToast } from "@/components/toast-provider";

const inputClass =
  "h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30";

export function ContactDetailsForm({ email: initialEmail, phone: initialPhone }: { email: string; phone: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(initialPhone);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateContactInfo({ email, phone });
      if (!res.ok) {
        setFormError(res.message ?? null);
        const errs = res.fieldErrors ?? {};
        setFieldErrors(errs);
        if (errs.email) setEmail(initialEmail);
        if (errs.phone) setPhone("");
        return;
      }
      setFormError(null);
      setFieldErrors({});
      showToast("success", "Contact details updated");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      {formError ? <p className="text-sm font-medium text-danger">{formError}</p> : null}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Email (your login)</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className={inputClass}
        />
        {fieldErrors.email ? <span className="text-xs text-danger">{fieldErrors.email}</span> : null}
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Phone</span>
        <input
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="077 123 4567"
          className={inputClass}
        />
        {fieldErrors.phone ? <span className="text-xs text-danger">{fieldErrors.phone}</span> : null}
      </label>
      <Button type="submit" loading={pending} loadingText="Saving..." className="lg:w-auto lg:min-w-[200px] lg:self-start">
        Save contact details
      </Button>
    </form>
  );
}
