"use client";

import { useFormStatus } from "react-dom";
import type { ButtonHTMLAttributes } from "react";
import { ThreeDotLoader } from "./three-dot-loader";

// A plain inline text submit button (e.g. "Remove", "Cancel") that shows a
// small spinner while its parent <form action> is pending, instead of the
// full Button component's padded box.
export function SubmitTextButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex items-center justify-center gap-1 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    >
      {pending ? <ThreeDotLoader size="sm" /> : children}
    </button>
  );
}
