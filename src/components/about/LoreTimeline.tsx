"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import LoreCard, { type LoreCardData } from "./LoreCard";

/** Pixels of scrolling that move focus on by one card. */
const SCROLL_PER_CARD = 130;

/** Pixels between the tops of neighboring cards. */
const DESKTOP = { imageHeight: 154, stacked: 36, beforeFocus: 122, afterFocus: 122 };
// Mobile leaves room under the focused card for its caption.
const MOBILE = { imageHeight: 137, stacked: 20, beforeFocus: 84, afterFocus: 244 };

type Layout = typeof DESKTOP;

/** Top of every card when `focus` (a fractional index) is the focused one. */
function cardTops(count: number, focus: number, layout: Layout) {
  const closeness = (index: number) => Math.max(0, 1 - Math.abs(index - focus));
  const tops = [0];
  for (let index = 1; index < count; index++) {
    const gap =
      layout.stacked +
      (layout.beforeFocus - layout.stacked) * closeness(index) +
      (layout.afterFocus - layout.stacked) * closeness(index - 1);
    tops.push(tops[index - 1] + gap);
  }
  return tops;
}

/**
 * LoreTimeline - A stack of cards on a vertical line that stays pinned while
 * you scroll through it. One card is focused at a time; the rest tuck behind
 * their neighbors. One spring drives every position, size and fade.
 */
export default function LoreTimeline({ items }: { items: LoreCardData[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLOListElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const [layout, setLayout] = useState<Layout>(DESKTOP);
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const focus = useSpring(0, { stiffness: 170, damping: 26, restDelta: 0.001 });

  const lastIndex = items.length - 1;
  const lastTop = cardTops(items.length, Math.min(1, lastIndex), layout)[lastIndex];
  const stackHeight = lastTop + layout.imageHeight;

  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setLayout(query.matches ? DESKTOP : MOBILE);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const place = useCallback(
    (value: number) => {
      const stack = stackRef.current;
      const line = lineRef.current;
      if (!stack || !line) return;

      const tops = cardTops(items.length, value, layout);
      stack.querySelectorAll("li").forEach((card, index) => {
        const distance = Math.abs(index - value);
        const closeness = Math.max(0, 1 - distance);
        const scale = 1 - 0.12 * Math.min(distance, 1) - 0.025 * Math.max(distance - 1, 0);
        card.style.transform = `translate3d(0, ${tops[index]}px, 0)`;
        card.style.zIndex = String(items.length - Math.round(distance));
        card.style.setProperty("--focus", String(closeness));
        card.style.setProperty("--focus-row", `${closeness}fr`);
        card.style.setProperty("--card-scale", String(scale));
      });

      const from = Math.min(Math.max(Math.floor(value), 0), lastIndex);
      const to = Math.min(from + 1, lastIndex);
      const tip = tops[from] + (tops[to] - tops[from]) * (value - from);
      line.style.transform = `scaleY(${tip / stackHeight})`;
    },
    [items.length, lastIndex, layout, stackHeight],
  );

  useLayoutEffect(() => place(focus.get()), [focus, place]);
  useMotionValueEvent(focus, "change", place);

  useMotionValueEvent(scrollY, "change", () => {
    const track = trackRef.current;
    const stack = stackRef.current;
    if (!track || !stack) return;
    // How far the pinned stack has traveled down its track.
    const traveled = stack.getBoundingClientRect().top - track.getBoundingClientRect().top;
    const index = Math.min(Math.max(Math.round(traveled / SCROLL_PER_CARD), 0), lastIndex);
    if (reduceMotion) focus.jump(index);
    else focus.set(index);
  });

  const scrollToCard = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const pinnedTop = (window.innerHeight - stackHeight) / 2;
    window.scrollTo({
      top: window.scrollY + track.getBoundingClientRect().top - pinnedTop + index * SCROLL_PER_CARD,
    });
  };

  return (
    <div ref={trackRef} style={{ height: stackHeight + lastIndex * SCROLL_PER_CARD }}>
      <ol
        ref={stackRef}
        className="sticky isolate w-full"
        style={{ height: stackHeight, top: `calc((100vh - ${stackHeight}px) / 2)` }}
      >
        <span
          ref={lineRef}
          aria-hidden
          className="absolute left-[3px] h-full w-px origin-top bg-zinc-200 md:left-[91px]"
          style={{ top: layout.imageHeight / 2 }}
        />
        {items.map((item, index) => (
          <li
            key={item.id}
            className="pointer-events-none absolute inset-x-0 top-0 pl-6 will-change-transform md:pl-[124px]"
            onFocus={(event) => {
              // Clicks focus links too; only keyboard focus should move the stack.
              if (event.target.matches(":focus-visible")) scrollToCard(index);
            }}
          >
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 flex items-center"
              style={{ height: layout.imageHeight }}
            >
              {item.date !== items[index - 1]?.date && (
                <span className="absolute left-0 hidden font-['Michelle',sans-serif] text-base tracking-[0.005em] text-zinc-400 opacity-[calc(0.5+0.5*var(--focus))] md:block">
                  {item.date}
                </span>
              )}
              <span className="absolute left-0 rounded-full bg-white ring-4 ring-white md:left-[88px]">
                <span className="block size-[7px] rounded-full bg-zinc-500 opacity-[calc(0.35+0.65*var(--focus))]" />
              </span>
            </div>
            <LoreCard data={item} />
          </li>
        ))}
      </ol>
    </div>
  );
}
