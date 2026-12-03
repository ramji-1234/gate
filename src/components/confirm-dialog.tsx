"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Button } from "./button";

export function ConfirmDialog({
  triggerLabel,
  triggerIcon,
  triggerClassName,
  hideTriggerLabel = false,
  hideTrigger = false,
  open: openProp,
  onOpenChange,
  title,
  description,
  confirmLabel,
  confirmVariant = "danger",
  onConfirm,
}: {
  triggerLabel: string;
  triggerIcon?: ReactNode;
  triggerClassName?: string;
  hideTriggerLabel?: boolean;
  /** Skip rendering the built-in trigger button, for callers that open this dialog from their own UI via `open`/`onOpenChange`. */
  hideTrigger?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  confirmVariant?: "danger" | "primary";
  onConfirm: () => void | Promise<void>;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  const [pending, startTransition] = useTransition();

  function setOpen(next: boolean) {
    onOpenChange?.(next);
    if (openProp === undefined) setInternalOpen(next);
  }

  function handleConfirm() {
    startTransition(async () => {
      await onConfirm();
      setOpen(false);
    });
  }

  return (
    <>
      {hideTrigger ? null : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={triggerClassName}
          aria-label={hideTriggerLabel ? triggerLabel : undefined}
        >
          {triggerIcon}
          {hideTriggerLabel ? <span className="sr-only">{triggerLabel}</span> : triggerLabel}
        </button>
      )}

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 px-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <div className="w-full max-w-sm rounded-[20px] bg-white p-6 shadow-2xl">
            <h2 id="confirm-dialog-title" className="text-lg font-bold text-navy">
              {title}
            </h2>
            <p className="mt-2 text-sm text-navy/70">{description}</p>
            <div className="mt-6 flex gap-3">
              <Button variant="outline" onClick={() => setOpen(false)} disabled={pending} size="md">
                Cancel
              </Button>
              <Button variant={confirmVariant} onClick={handleConfirm} loading={pending} size="md">
                {confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
