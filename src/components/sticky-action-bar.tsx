import type { ReactNode } from "react";

// Pins its children to the bottom of the viewport instead of the end of
// the page's normal flow, so a form or action list's main button is
// visible right away on a long screen instead of requiring a scroll to
// find it. Only use this for a view that's the one thing on screen while
// it's showing (a dedicated form page, a single mode of a multi-step
// flow) - never for a button that's just one section of a longer page
// with unrelated content below it, since a fixed bar would then keep
// floating over that other content too.
//
// The caller is responsible for giving the scrollable content above this
// bar enough bottom padding that its last field isn't hidden behind it.
// Defaults to the width most callers use (max-w-xs); pass className to
// override it (e.g. "max-w-sm") to match whatever width the rest of that
// view actually uses - don't just copy a value from elsewhere.
export function StickyActionBar({ children, className = "max-w-xs" }: { children: ReactNode; className?: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-navy/10 bg-bg/95 backdrop-blur-sm">
      <div
        className={`mx-auto flex w-full flex-col gap-3 px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
