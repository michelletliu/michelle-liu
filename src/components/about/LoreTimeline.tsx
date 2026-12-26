"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import LoreCard, { type LoreCardData } from "./LoreCard";

/**
 * LoreTimeline - Vertical timeline whose line follows your scroll.
 * One card is focused at a time: the one the tip of the line has reached,
 * or the one last hovered or tabbed to. The rest sit back, smaller and faded.
 */
export default function LoreTimeline({ items }: { items: LoreCardData[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.6", "end 0.85"],
  });
  // The spring lags behind jumps, so focus still passes through cards in order.
  const drawn = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });

  useMotionValueEvent(drawn, "change", (value) => {
    const list = ref.current;
    if (!list) return;
    const tip = value * list.offsetHeight;
    const reached = Array.from(list.querySelectorAll("li")).filter(
      (element) => tip > element.offsetTop,
    );
    setFocusedIndex(reached.length - 1);
  });

  return (
    <ol ref={ref} className="relative flex w-full flex-col gap-8 md:gap-10">
      <motion.span
        aria-hidden
        className="absolute left-[3px] top-2 bottom-0 w-px origin-top bg-gradient-to-b from-zinc-200 from-85% to-transparent md:left-[115px]"
        style={{ scaleY: reduceMotion ? 1 : drawn }}
      />
      {items.map((item, index) => {
        const focused = index === focusedIndex;
        const fade = clsx(
          "transition-[opacity,scale] duration-500 ease-out motion-reduce:scale-100 motion-reduce:opacity-100 motion-reduce:transition-none",
          !focused && "opacity-30",
        );

        return (
          <li key={item.id} className="relative pl-6 md:pl-[148px]">
            {item.date !== items[index - 1]?.date && (
              <span
                aria-hidden
                className={clsx(
                  fade,
                  "absolute left-0 top-0 hidden font-['Michelle',sans-serif] text-base leading-normal tracking-[0.005em] text-zinc-400 md:block",
                )}
              >
                {item.date}
              </span>
            )}
            <span
              aria-hidden
              className={clsx(
                "absolute left-0 top-2 size-[7px] rounded-full ring-4 ring-white transition-colors duration-500 md:left-28",
                focused ? "bg-zinc-500" : "bg-zinc-200",
              )}
            />
            <div
              className={clsx(fade, "w-fit origin-top-left", !focused && "scale-[0.85]")}
              onFocus={() => setFocusedIndex(index)}
              onPointerMove={(event) => {
                // Browsers also fire this when the page scrolls under a still cursor.
                const moved = event.movementX !== 0 || event.movementY !== 0;
                if (event.pointerType === "mouse" && moved) setFocusedIndex(index);
              }}
            >
              <LoreCard data={item} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
