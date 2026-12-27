"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import LoreCard, { type LoreCardData } from "./LoreCard";

/** How far down the screen the focused card sits, leaving room for the one before it. */
const FOCUS_OFFSET = 160;

/** Least scrolling between one card taking focus and the next. */
const MIN_SCROLL_STEP = 60;

/** Cards shrink and fade a little with each step from focus. */
const cardScale = (distance: number) => Math.max(0.8, 1 - 0.07 * distance);
const imageOpacity = (distance: number) =>
  distance < 1 ? 1 - 0.55 * distance : Math.max(0.12, 0.45 * 0.55 ** (distance - 1));
const textOpacity = (distance: number) => Math.max(0.35, imageOpacity(distance));

/**
 * LoreTimeline - Cards along a vertical line. Scrolling focuses one card at a
 * time; the rest are smaller and faded. Cards never change position, so the
 * only movement besides the scroll is the focused card growing in place.
 *
 * Each card has a dot, and each date shows once, beside its first card. Both
 * stick near the top of the screen until the next dot or date pushes them off.
 */
export default function LoreTimeline({ items }: { items: LoreCardData[] }) {
  const listRef = useRef<HTMLOListElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const focus = useSpring(0, { stiffness: 220, damping: 32, restDelta: 0.001 });

  const lastIndex = items.length - 1;
  /** Consecutive cards that share a date, with each card's index in the list. */
  const dateGroups = useMemo(() => {
    const groups: { item: LoreCardData; index: number }[][] = [];
    items.forEach((item, index) => {
      if (index > 0 && item.date === items[index - 1].date) groups[groups.length - 1].push({ item, index });
      else groups.push([{ item, index }]);
    });
    return groups;
  }, [items]);

  const getCards = () => [...(listRef.current?.querySelectorAll<HTMLElement>("[data-card]") ?? [])];

  const paint = useCallback(
    (value: number) => {
      const list = listRef.current;
      const line = lineRef.current;
      if (!list || !line) return;

      const cards = getCards();
      const listTop = list.getBoundingClientRect().top;
      const tops = cards.map((card) => card.getBoundingClientRect().top - listTop);

      cards.forEach((card, index) => {
        const distance = Math.abs(index - value);
        card.style.setProperty("--card-scale", String(cardScale(distance)));
        card.style.setProperty("--image-opacity", String(imageOpacity(distance)));
        card.style.setProperty("--text-opacity", String(textOpacity(distance)));
      });

      list.querySelectorAll<HTMLElement>("[data-date]").forEach((date, index) => {
        const distances = dateGroups[index].map((card) => Math.abs(card.index - value));
        const closeness = Math.max(0, 1 - Math.min(...distances));
        date.style.opacity = String(0.5 + 0.5 * closeness);
      });

      // Below the focused dot, the line fades out halfway to the next one.
      const from = Math.min(Math.max(Math.floor(value), 0), lastIndex);
      const progress = value - from;
      const gapAfter = (index: number) => (index < lastIndex ? tops[index + 1] - tops[index] : 0);
      const below = (gapAfter(from) * (1 - progress) + gapAfter(from + 1) * progress) / 2;
      line.style.height = `${tops[from] + gapAfter(from) * progress + below}px`;
      line.style.setProperty("--fade", `${below}px`);
    },
    [dateGroups, lastIndex],
  );

  /** For each card, the page scroll position that brings it to the focus spot. */
  const scrollStops = useCallback(() => {
    const pageEnd = document.documentElement.scrollHeight - window.innerHeight;
    return getCards().map((card, index) => {
      const top = window.scrollY + card.getBoundingClientRect().top;
      // The page can end before the last cards reach that spot.
      return Math.min(top - FOCUS_OFFSET, pageEnd - (lastIndex - index) * MIN_SCROLL_STEP);
    });
  }, [lastIndex]);

  const followScroll = useCallback(() => {
    const distances = scrollStops().map((stop) => Math.abs(stop - window.scrollY));
    const nearest = distances.indexOf(Math.min(...distances));
    if (reduceMotion) focus.jump(nearest);
    else focus.set(nearest);
  }, [focus, reduceMotion, scrollStops]);

  useLayoutEffect(() => {
    const repaint = () => paint(focus.get());
    repaint();
    // Captions rewrap when the screen or font changes, which moves the cards.
    const observer = new ResizeObserver(repaint);
    if (listRef.current) observer.observe(listRef.current);
    return () => observer.disconnect();
  }, [focus, paint]);
  useEffect(followScroll, [followScroll]);
  useMotionValueEvent(focus, "change", paint);
  useMotionValueEvent(scrollY, "change", followScroll);

  const scrollToCard = (index: number) => {
    window.scrollTo({ top: scrollStops()[index], behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <ol
      ref={listRef}
      className="relative isolate w-full [--dot-top:calc(var(--image-height)/2-12px)] [--image-height:137px] md:[--image-height:154px]"
    >
      {/* Runs from the first dot to just past the focused one */}
      <span
        ref={lineRef}
        aria-hidden
        className="absolute left-[2.5px] top-[calc(var(--image-height)/2)] w-0.5 bg-[linear-gradient(to_top,transparent,var(--color-zinc-100)_var(--fade))] md:left-[90.5px]"
      />
      {dateGroups.map((group) => (
        <li key={group[0].item.id} className="group/date relative">
          {/* Reaches down to the next date's dot */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-0 top-[var(--dot-top)] z-10 h-full group-last/date:bottom-0 group-last/date:h-auto"
          >
            {/* The bottom padding keeps space between a stuck date and the next */}
            <div className="sticky top-8 pb-4">
              <div className="flex h-6 items-center">
                <span data-date className="hidden whitespace-nowrap font-['Michelle',sans-serif] text-base tracking-[0.005em] text-zinc-400 md:block">
                  {group[0].item.date}
                </span>
              </div>
            </div>
          </div>
          {group.map(({ item, index }) => (
            <div
              key={item.id}
              data-card
              className="group/card pointer-events-none relative pb-10 pl-6 min-[22.5rem]:pl-10 md:pb-7 md:pl-[124px] md:group-last/date:last:pb-0"
              onClickCapture={(event) => {
                // Only the focused card opens its link; clicking another brings it
                // to the top. Keyboard clicks (detail 0) always open the link.
                if (event.detail === 0 || index === Math.round(focus.get())) return;
                event.preventDefault();
                event.stopPropagation();
                scrollToCard(index);
              }}
              onFocus={(event) => {
                // Clicks focus links too; only keyboard focus should scroll.
                if (event.target.matches(":focus-visible")) scrollToCard(index);
              }}
            >
              {/* Reaches down to the next card's dot */}
              <div
                aria-hidden
                className="absolute left-0 top-[var(--dot-top)] z-10 h-full group-last/date:group-last/card:bottom-0 group-last/date:group-last/card:h-auto md:left-[88px]"
              >
                <div className="sticky top-8 pb-4">
                  <div className="flex h-6 items-center">
                    <span data-dot className="size-[7px] rounded-full bg-zinc-200 ring-4 ring-white" />
                  </div>
                </div>
              </div>
              <LoreCard data={item} />
            </div>
          ))}
        </li>
      ))}
    </ol>
  );
}
