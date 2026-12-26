"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import LoreCard, { type LoreCardData } from "./LoreCard";

/** Pixels between the tops of neighboring cards. */
const DESKTOP = { imageHeight: 154, stacked: 122, beforeFocus: 166, afterFocus: 166 };
// Mobile leaves room under the focused card for its caption.
const MOBILE = { imageHeight: 137, stacked: 108, beforeFocus: 148, afterFocus: 248 };

type Layout = typeof DESKTOP;

/** How far down the screen the list sits after jumping to Lore from the sidebar. */
const LANDING_OFFSET = 160;

/** Least scrolling between one card taking focus and the next. */
const MIN_SCROLL_STEP = 60;

/** The white card behind shows through more the further a card is from focus. */
const imageOpacity = (distance: number) =>
  distance < 1 ? 1 - 0.5 * distance : 0.5 * 0.7 ** (distance - 1);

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
 * LoreTimeline - Lightly overlapping cards along a vertical line. Scrolling
 * focuses one card at a time; the rest sit back behind it, smaller and faded.
 * One spring drives every position, size and fade.
 */
export default function LoreTimeline({ items }: { items: LoreCardData[] }) {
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
        card.style.transform = `translate3d(0, ${tops[index]}px, 0)`;
        card.style.zIndex = String(items.length - Math.round(distance));
        card.style.setProperty("--focus", String(closeness));
        card.style.setProperty("--focus-row", `${closeness}fr`);
        card.style.setProperty("--image-opacity", String(imageOpacity(distance)));
        card.style.setProperty("--card-scale", String(0.88 + 0.12 * closeness));
      });

      const from = Math.min(Math.max(Math.floor(value), 0), lastIndex);
      const to = Math.min(from + 1, lastIndex);
      const tip = tops[from] + (tops[to] - tops[from]) * (value - from);
      line.style.transform = `scaleY(${tip / stackHeight})`;
    },
    [items.length, lastIndex, layout, stackHeight],
  );

  /** For each card, the page scroll position that focuses it. */
  const scrollStops = useCallback(() => {
    const listTop = window.scrollY + (stackRef.current?.getBoundingClientRect().top ?? 0);
    const landing = listTop - LANDING_OFFSET;
    const pageEnd = document.documentElement.scrollHeight - window.innerHeight;

    return items.map((_, index) => {
      const cardMiddle = cardTops(items.length, index, layout)[index] + layout.imageHeight / 2;
      const centered = listTop + cardMiddle - window.innerHeight / 2;
      // The first cards can't center without scrolling above the heading, and on
      // tall screens the page can end before the last ones do.
      const earliest = landing + index * MIN_SCROLL_STEP;
      const latest = pageEnd - (lastIndex - index) * MIN_SCROLL_STEP;
      return Math.min(index === 0 ? landing : Math.max(centered, earliest), latest);
    });
  }, [items, lastIndex, layout]);

  const followScroll = useCallback(() => {
    const distances = scrollStops().map((stop) => Math.abs(stop - window.scrollY));
    const index = distances.indexOf(Math.min(...distances));
    if (reduceMotion) focus.jump(index);
    else focus.set(index);
  }, [focus, reduceMotion, scrollStops]);

  useLayoutEffect(() => place(focus.get()), [focus, place]);
  useEffect(followScroll, [followScroll]);
  useMotionValueEvent(focus, "change", place);
  useMotionValueEvent(scrollY, "change", followScroll);

  const scrollToCard = (index: number) => {
    window.scrollTo({ top: scrollStops()[index], behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <ol ref={stackRef} className="relative isolate w-full" style={{ height: stackHeight }}>
      <span
        ref={lineRef}
        aria-hidden
        className="absolute left-[3px] h-full w-px origin-top bg-gradient-to-t from-zinc-400 to-transparent md:left-[91px]"
        style={{ top: layout.imageHeight / 2 }}
      />
      {items.map((item, index) => (
        <li
          key={item.id}
          className="pointer-events-none absolute inset-x-0 top-0 pl-6 will-change-transform md:pl-[124px]"
          onClickCapture={(event) => {
            // Only the focused card opens its link; clicking another brings it
            // to the center. Keyboard clicks (detail 0) always open the link.
            if (event.detail === 0 || index === Math.round(focus.get())) return;
            event.preventDefault();
            event.stopPropagation();
            scrollToCard(index);
          }}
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
  );
}
