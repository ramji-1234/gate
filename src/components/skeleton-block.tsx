// A pulsing placeholder block for loading.tsx fallbacks, shaped by className.
export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-[20px] bg-navy/10 ${className}`} />;
}
