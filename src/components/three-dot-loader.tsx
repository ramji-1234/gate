const SIZE_CLASSES = {
  sm: "h-1 w-1",
  md: "h-1.5 w-1.5",
};

// The "thinking" indicator style used by Claude Code: three dots pulsing
// one after another, instead of a spinning ring. Dots use the current
// text color, so they read correctly on any button variant.
export function ThreeDotLoader({ size = "md" }: { size?: "sm" | "md" }) {
  const dot = SIZE_CLASSES[size];
  return (
    <span className="inline-flex items-center gap-1" role="status" aria-label="Loading">
      <span className={`${dot} animate-[dot-bounce_1.2s_ease-in-out_infinite] rounded-full bg-current`} />
      <span
        className={`${dot} animate-[dot-bounce_1.2s_ease-in-out_infinite] rounded-full bg-current`}
        style={{ animationDelay: "0.15s" }}
      />
      <span
        className={`${dot} animate-[dot-bounce_1.2s_ease-in-out_infinite] rounded-full bg-current`}
        style={{ animationDelay: "0.3s" }}
      />
    </span>
  );
}
