"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Check } from "lucide-react";

const DISMISS_THRESHOLD = 90;
const FLY_OUT_DISTANCE = 500;

// Swipe-right-to-dismiss, like a mail app: drag the card right and a green
// "dismissed" strip shows through underneath, past a threshold it flies off
// and the parent removes it. A one-time nudge animation on first render
// hints that the card is swipeable, for anyone who wouldn't otherwise guess.
export function GateApprovalCard({ children, onSwiped }: { children: ReactNode; onSwiped: () => void }) {
  const [translateX, setTranslateX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const startXRef = useRef<number | null>(null);

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    if (dismissed) return;
    startXRef.current = e.clientX;
    setDragging(true);
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!dragging || startXRef.current === null) return;
    const delta = e.clientX - startXRef.current;
    setTranslateX(Math.max(0, delta));
  }

  function endDrag() {
    if (!dragging) return;
    setDragging(false);
    startXRef.current = null;
    if (translateX > DISMISS_THRESHOLD) {
      setDismissed(true);
      setTranslateX(FLY_OUT_DISTANCE);
      setTimeout(onSwiped, 200);
    } else {
      setTranslateX(0);
    }
  }

  return (
    <li className="relative overflow-hidden rounded-[20px]">
      <div
        className="absolute inset-0 flex items-center gap-2 rounded-[20px] bg-success px-6 font-semibold text-white"
        aria-hidden="true"
      >
        <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
        Dismissed
      </div>
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          transform: `translateX(${translateX}px)`,
          transition: dragging ? "none" : "transform 200ms ease-out",
          touchAction: "pan-y",
        }}
        className="relative flex flex-col gap-2 rounded-[20px] bg-white p-4 shadow-sm"
      >
        <div className="swipe-hint">{children}</div>
      </div>
    </li>
  );
}
