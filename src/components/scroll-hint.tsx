"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

// A small "more below" cue for a view whose content can be taller than the
// viewport. Shown only while the page actually overflows it and there's
// still unscrolled content below - never a static decoration claiming
// there's more to scroll to when there isn't.
export function ScrollHint() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function update() {
      const { scrollHeight } = document.documentElement;
      const atBottom = window.scrollY + window.innerHeight >= scrollHeight - 4;
      setVisible(scrollHeight > window.innerHeight + 4 && !atBottom);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer.disconnect();
    };
  }, []);

  if (!visible) return null;

  return (
    <div className="flex animate-bounce items-center gap-1 rounded-full bg-navy/10 px-3 py-1 text-xs font-semibold text-navy/60">
      Scroll for more
      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
    </div>
  );
}
