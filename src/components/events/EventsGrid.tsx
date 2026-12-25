"use client";

import clsx from "clsx";
import { ScrollReveal } from "../shared/ScrollReveal";
import EventPolaroid from "./EventPolaroid";
import { EVENTS, FALLBACK_PHOTOS } from "./events";
import { useEventPhotos } from "./useEventPhotos";

type EventsGridProps = {
  /** Show only the most recent events (e.g. when embedded on About) */
  limit?: number;
  className?: string;
};

/** Self-contained polaroid grid of events; each one opens as a post. */
export default function EventsGrid({ limit, className }: EventsGridProps) {
  const photos = useEventPhotos();

  return (
    <div className={clsx("grid w-full grid-cols-2 gap-4 md:grid-cols-3 md:gap-8", className)}>
      {EVENTS.slice(0, limit).map((event, index) => (
        <ScrollReveal key={event.slug} delay={(index % 3) * 80}>
          <EventPolaroid
            event={event}
            photos={photos[event.slug] ?? FALLBACK_PHOTOS[event.slug]}
            index={index}
          />
        </ScrollReveal>
      ))}
    </div>
  );
}
