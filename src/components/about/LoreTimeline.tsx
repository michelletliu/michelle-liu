"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  type MotionValue,
} from "framer-motion";
import LoreCard, { type LoreCardData } from "./LoreCard";

/**
 * LoreTimeline - Vertical timeline whose line draws as you scroll.
 * Each card appears when the tip of the line reaches it, then stays.
 */
export default function LoreTimeline({ items }: { items: LoreCardData[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const reduceMotion = !!useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.7", "end 0.9"],
  });

  // Only ever advances, so scrolling back up doesn't erase the line.
  const furthest = useMotionValue(0);
  useMotionValueEvent(scrollYProgress, "change", (value) => {
    furthest.set(Math.max(furthest.get(), value));
  });
  // The spring lags behind jumps, so cards still arrive one by one.
  const drawn = useSpring(furthest, { stiffness: 90, damping: 28, restDelta: 0.001 });

  return (
    <ol ref={ref} className="relative flex w-full flex-col gap-10 md:gap-12">
      <motion.span
        aria-hidden
        className="absolute left-[3px] top-2 bottom-0 w-px origin-top bg-gradient-to-b from-zinc-200 from-85% to-transparent md:left-[115px]"
        style={{ scaleY: reduceMotion ? 1 : drawn }}
      />
      {items.map((item, index) => (
        <LoreTimelineItem
          key={item.id}
          item={item}
          showDate={item.date !== items[index - 1]?.date}
          drawn={drawn}
          reduceMotion={reduceMotion}
        />
      ))}
    </ol>
  );
}

type LoreTimelineItemProps = {
  item: LoreCardData;
  /** False when the previous card has the same date */
  showDate: boolean;
  drawn: MotionValue<number>;
  reduceMotion: boolean;
};

function LoreTimelineItem({ item, showDate, drawn, reduceMotion }: LoreTimelineItemProps) {
  const ref = useRef<HTMLLIElement>(null);
  const [reached, setReached] = useState(false);
  const visible = reached || reduceMotion;

  useMotionValueEvent(drawn, "change", (value) => {
    const element = ref.current;
    const list = element?.parentElement;
    if (reached || !element || !list) return;
    if (value * list.offsetHeight >= element.offsetTop) setReached(true);
  });

  const fade = clsx(
    "transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none",
    !visible && "opacity-0",
  );

  return (
    <li ref={ref} className="relative pl-6 md:pl-[148px]">
      {showDate && (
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
          fade,
          "absolute left-0 top-2 size-[7px] rounded-full bg-zinc-400 ring-4 ring-white md:left-28",
          !visible && "scale-0",
        )}
      />
      <LoreCard
        data={item}
        className={clsx(fade, !visible && "translate-y-4 focus-visible:opacity-100")}
      />
    </li>
  );
}
