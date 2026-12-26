"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import LoreCard, { type LoreCardData } from "./LoreCard";

type Layout = {
  imageHeight: number;
  /** Clear space above and below the focused card. */
  gap: number;
  /** Pixels that cards away from focus overlap by. */
  overlap: number;
  /** Height of each card's caption when it sits under the image (mobile only). */
  captionHeights?: number[];
};

const DESKTOP: Layout = { imageHeight: 154, gap: 32, overlap: 4 };
const MOBILE: Layout = { imageHeight: 137, gap: 40, overlap: 12 };

/** Height of a date's row, which is centered on its card. */
const DATE_HEIGHT = 24;

/** How far down the screen the list sits after jumping to Lore from the sidebar. */
const LANDING_OFFSET = 160;

/** Least scrolling between one card taking focus and the next. */
const MIN_SCROLL_STEP = 60;

/** Once scrolling pauses this long (ms), the nearest card takes full focus. */
const SETTLE_DELAY = 100;

/** Cards shrink, and fade to the white behind them, with each step from focus. */
const cardScale = (distance: number) =>
  distance < 1 ? 1 - 0.12 * distance : Math.max(0.5, 0.88 * 0.87 ** (distance - 1));
const imageOpacity = (distance: number) =>
  distance < 1 ? 1 - 0.65 * distance : Math.max(0.04, 0.35 * 0.5 ** (distance - 1));

/** Top of every card when `focus` (a fractional index) is the focused one. */
function cardTops(count: number, focus: number, layout: Layout) {
  const height = (index: number) => layout.imageHeight * cardScale(Math.abs(index - focus));
  const closeness = (index: number) => Math.max(0, 1 - Math.abs(index - focus));
  const captionHeight = (index: number) => layout.captionHeights?.[index] ?? 0;
  const tops = [0];
  for (let index = 1; index < count; index++) {
    const gap =
      (height(index - 1) + height(index)) / 2 -
      layout.overlap +
      (layout.gap + layout.overlap) * closeness(index) +
      (layout.gap + captionHeight(index - 1) + layout.overlap) * closeness(index - 1);
    tops.push(tops[index - 1] + gap);
  }
  return tops;
}

/**
 * Like cardTops, but slides the list down inside `listHeight` as focus nears
 * the end, so the last card always finishes at the bottom.
 */
function placedTops(count: number, focus: number, layout: Layout, listHeight: number) {
  const tops = cardTops(count, focus, layout);
  const slack = listHeight - layout.imageHeight - tops[count - 1];
  const shift = slack * (focus / Math.max(count - 1, 1));
  return tops.map((top) => top + shift);
}

/**
 * LoreTimeline - Lightly overlapping cards along a vertical line. Scrolling
 * focuses one card at a time; the rest sit back behind it, smaller and faded.
 * One spring drives every position, size and fade.
 *
 * Each date has one dot, beside its first card. Both stick near the top of the
 * screen while that date's cards scroll past, until the next date pushes them off.
 */
export default function LoreTimeline({ items }: { items: LoreCardData[] }) {
  const stackRef = useRef<HTMLOListElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const settleTimer = useRef<number>(undefined);
  const [layout, setLayout] = useState<Layout>(DESKTOP);
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const focus = useSpring(0, { stiffness: 400, damping: 40, restDelta: 0.001 });

  const lastIndex = items.length - 1;
  /** Index of the first card for each date. */
  const dateStarts = useMemo(
    () => items.flatMap((item, index) => (index === 0 || item.date !== items[index - 1].date ? [index] : [])),
    [items],
  );
  const stackHeight =
    layout.imageHeight +
    Math.max(...items.map((_, index) => cardTops(items.length, index, layout)[lastIndex]));

  // On mobile the last card's caption needs room below its image too.
  const captionSpace = layout.captionHeights?.[lastIndex] ?? 0;

  useLayoutEffect(() => {
    const cards = [...(stackRef.current?.querySelectorAll("li") ?? [])];
    const measure = () => {
      if (window.matchMedia("(min-width: 768px)").matches) {
        setLayout(DESKTOP);
        return;
      }
      const captionHeights = cards.map((card) => card.offsetHeight - MOBILE.imageHeight);
      setLayout({ ...MOBILE, captionHeights });
    };
    // Also catches captions rewrapping when the screen or font changes.
    const observer = new ResizeObserver(measure);
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [items]);

  const place = useCallback(
    (value: number) => {
      const stack = stackRef.current;
      const line = lineRef.current;
      if (!stack || !line) return;

      const tops = placedTops(items.length, value, layout, stackHeight);
      stack.querySelectorAll("li").forEach((card, index) => {
        const distance = Math.abs(index - value);
        const closeness = Math.max(0, 1 - distance);
        card.style.transform = `translate3d(0, ${tops[index]}px, 0)`;
        card.style.zIndex = String(items.length - Math.round(distance));
        card.style.setProperty("--focus", String(closeness));
        card.style.setProperty("--focus-row", `${closeness}fr`);
        card.style.setProperty("--image-opacity", String(imageOpacity(distance)));
        card.style.setProperty("--card-scale", String(cardScale(distance)));
      });

      // Dates use real layout, not transforms, so that CSS sticky follows them.
      stack.querySelectorAll<HTMLElement>("[data-date]").forEach((date, index) => {
        const first = dateStarts[index];
        const next = dateStarts[index + 1] ?? items.length;
        const end = next < items.length ? tops[next] : tops[lastIndex] + layout.imageHeight / 2;
        const isFocused = value > first - 1 && value < next;
        const closeness = isFocused ? Math.min(1, value - first + 1, next - value) : 0;
        date.style.top = `${tops[first] + (layout.imageHeight - DATE_HEIGHT) / 2}px`;
        date.style.height = `${end - tops[first]}px`;
        date.style.setProperty("--focus", String(closeness));
      });

      const from = Math.min(Math.max(Math.floor(value), 0), lastIndex);
      const progress = value - from;
      const gapAfter = (index: number) => (index < lastIndex ? tops[index + 1] - tops[index] : 0);
      const tip = tops[from] + gapAfter(from) * progress;
      // Below the focused dot, the line fades out halfway to the next one.
      const below = (gapAfter(from) * (1 - progress) + gapAfter(from + 1) * progress) / 2;
      line.style.transform = `translateY(${tops[0]}px)`;
      line.style.height = `${tip + below - tops[0]}px`;
      line.style.setProperty("--fade", `${below}px`);
    },
    [dateStarts, items.length, lastIndex, layout, stackHeight],
  );

  /** For each card, the page scroll position that focuses it. */
  const scrollStops = useCallback(() => {
    const listTop = window.scrollY + (stackRef.current?.getBoundingClientRect().top ?? 0);
    const landing = listTop - LANDING_OFFSET;
    const pageEnd = document.documentElement.scrollHeight - window.innerHeight;

    return items.map((_, index) => {
      const top = placedTops(items.length, index, layout, stackHeight)[index];
      const centered = listTop + top + layout.imageHeight / 2 - window.innerHeight / 2;
      // The first cards can't center without scrolling above the heading, and on
      // tall screens the page can end before the last ones do.
      const earliest = landing + index * MIN_SCROLL_STEP;
      const latest = pageEnd - (lastIndex - index) * MIN_SCROLL_STEP;
      return Math.min(index === 0 ? landing : Math.max(centered, earliest), latest);
    });
  }, [items, lastIndex, layout, stackHeight]);

  // Focus glides between cards along with the scroll, so nothing drifts
  // backward, then settles on the nearest card once scrolling pauses.
  const followScroll = useCallback(() => {
    const stops = scrollStops();
    const next = stops.findIndex((stop) => stop > window.scrollY);
    let position = next === -1 ? lastIndex : 0;
    if (next > 0) {
      position = next - 1 + (window.scrollY - stops[next - 1]) / (stops[next] - stops[next - 1]);
    }

    window.clearTimeout(settleTimer.current);
    if (reduceMotion) {
      focus.jump(Math.round(position));
      return;
    }
    focus.set(position);
    settleTimer.current = window.setTimeout(() => focus.set(Math.round(position)), SETTLE_DELAY);
  }, [focus, lastIndex, reduceMotion, scrollStops]);

  useLayoutEffect(() => place(focus.get()), [focus, place]);
  useEffect(() => {
    followScroll();
    return () => window.clearTimeout(settleTimer.current);
  }, [followScroll]);
  useMotionValueEvent(focus, "change", place);
  useMotionValueEvent(scrollY, "change", followScroll);

  const scrollToCard = (index: number) => {
    window.scrollTo({ top: scrollStops()[index], behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <ol ref={stackRef} className="relative isolate w-full" style={{ height: stackHeight + captionSpace }}>
      {/* Runs from the first dot to just past the focused one */}
      <span
        ref={lineRef}
        aria-hidden
        className="absolute left-[2.5px] w-0.5 bg-[linear-gradient(to_top,transparent,var(--color-zinc-100)_var(--fade))] md:left-[90.5px]"
        style={{ top: layout.imageHeight / 2 }}
      />
      {dateStarts.map((start) => (
        <div key={items[start].id} data-date aria-hidden className="pointer-events-none absolute left-0 z-50">
          {/* The bottom padding keeps space between a stuck date and the next */}
          <div className="sticky top-8 pb-4">
            <div className="flex items-center" style={{ height: DATE_HEIGHT }}>
              <span className="absolute left-0 hidden whitespace-nowrap font-['Michelle',sans-serif] text-base tracking-[0.005em] text-zinc-400 opacity-[calc(0.5+0.5*var(--focus))] md:block">
                {items[start].date}
              </span>
              <span className="size-[7px] rounded-full bg-zinc-200 ring-4 ring-white md:ml-[88px]" />
            </div>
          </div>
        </div>
      ))}
      {items.map((item, index) => (
        <li
          key={item.id}
          className="pointer-events-none absolute inset-x-0 top-0 pl-6 min-[22.5rem]:pl-10 will-change-transform md:pl-[124px]"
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
          <LoreCard data={item} />
        </li>
      ))}
    </ol>
  );
}
