"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { removeBlocked } from "./actions";
import { useToast } from "@/components/toast-provider";

export function RemoveBlockedButton({ entryId }: { entryId: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();

  function remove() {
    startTransition(async () => {
      const res = await removeBlocked(entryId);
      if (!res.ok) {
        showToast("error", res.message);
        return;
      }
      showToast("success", "Removed from blocked list");
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={remove}
      className="text-sm font-semibold text-danger active:opacity-70 disabled:opacity-50"
    >
      Remove
    </button>
  );
}
