"use client";

import { useFormStatus } from "react-dom";
import { useEffect, useState } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ThreeDotLoader } from "./three-dot-loader";

const LOADING_MESSAGE_INTERVAL_MS = 1400;

type ButtonVariant = "primary" | "secondary" | "danger" | "success" | "outline" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-accent text-white active:bg-accent/85 disabled:bg-accent/60",
  secondary: "bg-navy text-white active:bg-navy/85 disabled:bg-navy/60",
  danger: "bg-danger text-white active:bg-danger/85 disabled:bg-danger/60",
  success: "bg-success text-white active:bg-success/85 disabled:bg-success/60",
  outline: "border-2 border-navy/15 bg-white text-navy active:bg-navy/5 disabled:opacity-60",
  ghost: "text-navy active:bg-navy/5 disabled:opacity-60",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-sm gap-1.5",
  md: "h-12 px-5 text-base gap-2",
  lg: "h-14 px-6 text-lg gap-2",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Force the loading state even outside a <form> (e.g. a manual async onClick). */
  loading?: boolean;
  loadingText?: string;
  /** Cycles through these messages (e.g. ["Signing in...", "Almost there..."]) while loading, instead of a single static loadingText. */
  loadingMessages?: string[];
  icon?: ReactNode;
  fullWidth?: boolean;
}

// The one button used everywhere in the app: a consistent 20px radius,
// a built-in loading spinner (automatic inside a <form>, or explicit via
// the `loading` prop for manual async actions), and a small set of
// variants instead of one-off Tailwind classes scattered across pages.
export function Button({
  variant = "primary",
  size = "md",
  loading,
  loadingText,
  loadingMessages,
  icon,
  fullWidth = true,
  className = "",
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  const { pending } = useFormStatus();
  const isPending = (type === "submit" && pending) || Boolean(loading);
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    if (!isPending || !loadingMessages || loadingMessages.length < 2) {
      return;
    }
    const id = setInterval(() => {
      setMessageIndex((i) => (i + 1) % loadingMessages.length);
    }, LOADING_MESSAGE_INTERVAL_MS);
    return () => clearInterval(id);
  }, [isPending, loadingMessages]);

  const loadingLabel = loadingMessages && loadingMessages.length > 0 ? loadingMessages[messageIndex] : (loadingText ?? children);

  return (
    <button
      type={type}
      disabled={disabled || isPending}
      className={`inline-flex items-center justify-center rounded-[20px] font-semibold transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {isPending ? (
        <>
          <ThreeDotLoader />
          {loadingLabel}
        </>
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </button>
  );
}
