"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useToast } from "./toast-provider";

// Mounted once in the root layout. Server actions that redirect on
// success or failure use withToast() to attach ?toast=&toastType= to the
// destination URL; this picks that up, shows it, and then strips it from
// the address bar so a refresh or back-navigation doesn't replay it.
export function ToastFromQuery() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { showToast } = useToast();

  useEffect(() => {
    const message = searchParams.get("toast");
    const type = searchParams.get("toastType");

    if (message && (type === "success" || type === "error")) {
      showToast(type, message);

      const params = new URLSearchParams(searchParams);
      params.delete("toast");
      params.delete("toastType");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }
    // Only re-run when the query string itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return null;
}
