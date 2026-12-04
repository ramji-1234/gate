"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { addGuard } from "./actions";
import { Button } from "@/components/button";
import { useToast } from "@/components/toast-provider";

const inputClass = "h-12 rounded-[20px] border border-navy/15 bg-white px-3 text-base text-navy";

export function AddGuardForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await addGuard({ fullName, email, password, phone });
      if (!res.ok) {
        setFormError(res.message ?? null);
        const errs = res.fieldErrors ?? {};
        setFieldErrors(errs);
        if (errs.fullName) setFullName("");
        if (errs.email) setEmail("");
        if (errs.password) setPassword("");
        if (errs.phone) setPhone("");
        return;
      }
      setFormError(null);
      setFieldErrors({});
      showToast("success", `${fullName} added as a guard`);
      setFullName("");
      setEmail("");
      setPassword("");
      setPhone("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {formError ? <p className="text-sm font-medium text-danger lg:col-span-2">{formError}</p> : null}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Name</span>
        <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className={inputClass} />
        {fieldErrors.fullName ? <span className="text-xs text-danger">{fieldErrors.fullName}</span> : null}
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Email (their login)</span>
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
        <span className="text-sm font-semibold text-navy">Initial password</span>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
            className={`${inputClass} w-full pr-11`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-navy/40"
          >
            {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
        {fieldErrors.password ? <span className="text-xs text-danger">{fieldErrors.password}</span> : null}
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Phone (optional)</span>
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
      <Button
        type="submit"
        loading={pending}
        loadingText="Adding guard..."
        className="lg:col-span-2 lg:w-auto lg:min-w-[200px] lg:justify-self-start"
      >
        Add guard
      </Button>
    </form>
  );
}
