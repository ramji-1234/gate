import type { ReactNode } from "react";

// A round profile photo, or a fallback icon/initials when there is none.
// Used wherever a person's name appears: the header, on-duty card,
// resident/guard lists, and the visit log.
export function Avatar({
  src,
  size = 40,
  fallback,
  shape = "rounded-full",
  className = "",
}: {
  src?: string | null;
  size?: number;
  fallback: ReactNode;
  /** Tailwind rounding class; defaults to a circle. */
  shape?: string;
  className?: string;
}) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-navy/10 ${shape} ${className}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={size} height={size} className="h-full w-full object-cover" />
      ) : (
        fallback
      )}
    </div>
  );
}
