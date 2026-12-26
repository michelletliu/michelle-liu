"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import LoreCard, { type LoreCardData } from "./LoreCard";

/** Image height, and the clear space above and below the focused card. */
const DESKTOP = { imageHeight: 154, spaceAbove: 20, spaceBelow: 20 };
// Mobile leaves room under the focused card for its caption.
const MOBILE = { imageHeight: 137, spaceAbove: 20, spaceBelow: 120 };

type Layout = typeof DESKTOP;

/** Pixels that cards away from focus overlap by. */
const OVERLAP = 12;

/** How far down the screen the list sits after jumping to Lore from the sidebar. */
const LANDING_OFFSET = 160;

/** How far the line reaches above the focused dot before fading out. */
const LINE_REACH = 420;

/** Least scrolling between one card taking focus and the next. */
const MIN_SCROLL_STEP = 60;

/** Cards shrink, and fade to the white behind them, with each step from focus. */
const cardScale = (distance: number) =>
  distance < 1 ? 1 - 0.12 * distance : Math.max(0.5, 0.88 * 0.87 ** (distance - 1));
const imageOpacity = (distance: number) =>
  distance < 1 ? 1 - 0.65 * distance : Math.max(0.04, 0.35 * 0.5 ** (distance - 1));

/** Top of every card when `focus` (a fractional index) is the focused one. */
function cardTops(count: number, focus: number, layout: Layout) {
  const height = (index: number) => layout.imageHeight * cardScale(Math.abs(index - focus));
  const closeness = (index: number) => Math.max(0, 1 - Math.abs(index - focus));
  const tops = [0];
  for (let index = 1; index < count; index++) {
    const gap =
      (height(index - 1) + height(index)) / 2 -
      OVERLAP +
      (layout.spaceAbove + OVERLAP) * closeness(index) +
      (layout.spaceBelow + OVERLAP) * closeness(index - 1);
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
 * The focused dot and year aren't attached to a card. They stay pinned on
 * screen while the cards scroll past, so they never appear to jump.
 */
export default function LoreTimeline({ items }: { items: LoreCardData[] }) {
  const stackRef = useRef<HTMLOListElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout>(DESKTOP);
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const focus = useSpring(0, { stiffness: 170, damping: 26, restDelta: 0.001 });

  const lastIndex = items.length - 1;
  const stackHeight =
    layout.imageHeight +
    Math.max(...items.map((_, index) => cardTops(items.length, index, layout)[lastIndex]));

  // On mobile the last card's caption needs room below its image too.
  const captionSpace = layout.spaceBelow - layout.spaceAbove;

  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setLayout(query.matches ? DESKTOP : MOBILE);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  /** For each card, the page scroll that focuses it and where its dot then sits. */
  const cardStops = useCallback(() => {
    const listTop = window.scrollY + (stackRef.current?.getBoundingClientRect().top ?? 0);
    const landing = listTop - LANDING_OFFSET;
    const pageEnd = document.documentElement.scrollHeight - window.innerHeight;

    return items.map((_, index) => {
      const top = placedTops(items.length, index, layout, stackHeight)[index];
      const dot = top + layout.imageHeight / 2;
      const centered = listTop + dot - window.innerHeight / 2;
      // The first cards can't center without scrolling above the heading, and on
      // tall screens the page can end before the last ones do.
      const earliest = landing + index * MIN_SCROLL_STEP;
      const latest = pageEnd - (lastIndex - index) * MIN_SCROLL_STEP;
      const scroll = Math.min(index === 0 ? landing : Math.max(centered, earliest), latest);
      return { scroll, dot };
    });
  }, [items, lastIndex, layout, stackHeight]);

  /** Position the pinned dot, and the line that runs through it. */
  const placePin = useCallback(
    (tops: number[], value: number) => {
      const stack = stackRef.current;
      const pin = pinRef.current;
      if (!stack || !pin) return;

      const stops = cardStops();
      const next = stops.findIndex((stop) => stop.scroll > window.scrollY);
      let dot = stops[next === -1 ? lastIndex : 0].dot;
      if (next > 0) {
        const [from, to] = [stops[next - 1], stops[next]];
        const progress = (window.scrollY - from.scroll) / (to.scroll - from.scroll);
        dot = from.dot + (to.dot - from.dot) * progress;
      }
      // CSS pins the dot to the middle of the screen. This only corrects for the
      // first and last cards, which focus above or below the middle.
      const pinned = pin.getBoundingClientRect().top - stack.getBoundingClientRect().top;

      const from = Math.min(Math.max(Math.floor(value), 0), lastIndex);
      const progress = value - from;
      const gapAfter = (index: number) => (index < lastIndex ? tops[index + 1] - tops[index] : 0);
      // Below the dot, the line fades out halfway to the next one.
      const below = (gapAfter(from) * (1 - progress) + gapAfter(from + 1) * progress) / 2;
      const above = Math.max(0, dot - tops[0] - layout.imageHeight / 2);

      stack.style.setProperty("--pin-offset", `${dot - pinned}px`);
      stack.style.setProperty("--line-above", `${Math.min(above, LINE_REACH)}px`);
      stack.style.setProperty("--line-below", `${below}px`);
    },
    [cardStops, lastIndex, layout],
  );

  const place = useCallback(
    (value: number) => {
      const stack = stackRef.current;
      if (!stack) return;

      const tops = placedTops(items.length, value, layout, stackHeight);
      placePin(tops, value);
      stack.querySelectorAll("li").forEach((card, index) => {
        const distance = Math.abs(index - value);
        const closeness = Math.max(0, 1 - distance);
        card.style.transform = `translate3d(0, ${tops[index]}px, 0)`;
        card.style.zIndex = String(items.length - Math.round(distance));
        card.style.setProperty("--focus", String(closeness));
        card.style.setProperty("--focus-row", `${closeness}fr`);
        card.style.setProperty("--image-opacity", String(imageOpacity(distance)));
        card.style.setProperty("--card-scale", String(cardScale(distance)));
        stack.style.setProperty(`--focus-${index}`, String(closeness));
      });
    },
    [items.length, layout, placePin, stackHeight],
  );

  const followScroll = useCallback(() => {
    const distances = cardStops().map((stop) => Math.abs(stop.scroll - window.scrollY));
    const index = distances.indexOf(Math.min(...distances));
    if (reduceMotion) focus.jump(index);
    else focus.set(index);
    placePin(placedTops(items.length, focus.get(), layout, stackHeight), focus.get());
  }, [cardStops, focus, items.length, layout, placePin, reduceMotion, stackHeight]);

  useLayoutEffect(() => place(focus.get()), [focus, place]);
  useEffect(() => {
    followScroll();
    window.addEventListener("resize", followScroll);
    return () => window.removeEventListener("resize", followScroll);
  }, [followScroll]);

  // Stopping between two cards would leave the focused one beside the pinned dot,
  // so ease the page onto the nearest card.
  useEffect(() => {
    if (reduceMotion) return;
    const settle = () => {
      const stops = cardStops().map((stop) => stop.scroll);
      if (window.scrollY < stops[0] || window.scrollY > stops[lastIndex]) return;
      const offsets = stops.map((stop) => stop - window.scrollY);
      const nearest = offsets.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
      if (Math.abs(nearest) > 1) window.scrollBy({ top: nearest, behavior: "smooth" });
    };
    window.addEventListener("scrollend", settle);
    return () => window.removeEventListener("scrollend", settle);
  }, [cardStops, lastIndex, reduceMotion]);

  useMotionValueEvent(focus, "change", place);
  useMotionValueEvent(scrollY, "change", followScroll);

  const scrollToCard = (index: number) => {
    window.scrollTo({ top: cardStops()[index].scroll, behavior: reduceMotion ? "auto" : "smooth" });
  };

  // The dot can travel from the first card's middle to the last one's.
  const pinTrack = { top: layout.imageHeight / 2, height: stackHeight - layout.imageHeight };

  return (
    <ol ref={stackRef} className="relative isolate w-full" style={{ height: stackHeight + captionSpace }}>
      {/* The line sits behind the cards' dots; the pinned dot sits in front */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 z-0" style={pinTrack}>
        <div className="sticky top-[50vh] h-0">
          <div
            className="absolute left-[2.5px] w-0.5 overflow-hidden text-zinc-100 md:left-[90.5px]"
            style={{
              bottom: "calc(-1 * var(--pin-offset) - var(--line-below))",
              height: "calc(var(--line-above) + var(--line-below))",
            }}
          >
            <div
              className="absolute inset-x-0 bottom-0"
              style={{
                height: `calc(${LINE_REACH}px + var(--line-below))`,
                backgroundImage: `linear-gradient(transparent, currentColor ${LINE_REACH}px, transparent)`,
              }}
            />
          </div>
        </div>
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 z-50" style={pinTrack}>
        <div ref={pinRef} className="sticky top-[50vh] h-0">
          <div className="absolute inset-x-0 flex translate-y-[calc(var(--pin-offset)-50%)] items-center">
            <span className="size-[7px] rounded-full bg-zinc-500 ring-4 ring-white md:ml-[88px]" />
            {items.map((item, index) => (
              <span
                key={item.id}
                className="absolute left-0 hidden font-['Michelle',sans-serif] text-base tracking-[0.005em] text-zinc-400 md:block"
                style={{ opacity: `var(--focus-${index})` }}
              >
                {item.date}
              </span>
            ))}
          </div>
        </div>
      </div>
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
              <span className="absolute left-0 hidden font-['Michelle',sans-serif] text-base tracking-[0.005em] text-zinc-400 opacity-[calc(0.5-0.5*var(--focus))] md:block">
                {item.date}
              </span>
            )}
            <span className="absolute left-0 rounded-full bg-white ring-4 ring-white md:left-[88px]">
              <span className="block size-[7px] rounded-full bg-zinc-500 opacity-[calc(0.35-0.35*var(--focus))]" />
            </span>
          </div>
          <LoreCard data={item} />
        </li>
      ))}
    </ol>
  );
}
