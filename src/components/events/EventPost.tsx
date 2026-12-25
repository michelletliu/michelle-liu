import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import clsx from "clsx";
import { Chevron } from "../icons/Chevron";
import { Close } from "../icons/Close";
import { ghostIconButtonClass } from "../shared/ghostIconButton";
import { iconSize } from "../shared/iconSizes";
import { INLINE_LINK_CLASS } from "../shared/inlineLink";
import ShimmerImage from "../shared/ShimmerImage";
import { eventImageUrl, formatEventDate, type LumaEvent } from "./events";

const FADE =
  "data-[state=open]:animate-[overlayFadeIn_200ms_ease-out] data-[state=closed]:animate-[overlayFadeOut_200ms_ease-in_forwards]";

type EventPostProps = {
  event: LumaEvent;
  /** Cover first */
  images: string[];
};

/** Expanded polaroid: swipe through the cover and photos, like a post. */
export default function EventPost({ event, images }: EventPostProps) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className={clsx("fixed inset-0 z-[99999] bg-zinc-100/95", FADE)} />
      <Dialog.Content
        aria-describedby={undefined}
        className={clsx(
          "pointer-events-none! fixed inset-0 z-[99999] flex items-center justify-center p-4 focus:outline-none",
          FADE,
        )}
      >
        <Dialog.Close
          className={ghostIconButtonClass(
            "sm",
            "pointer-events-auto fixed right-4 top-4 text-zinc-500",
          )}
          aria-label="Close event"
        >
          <Close size="12px" />
        </Dialog.Close>
        <div className="pointer-events-auto w-[min(90vw,65vh)] animate-[scaleIn_300ms_ease-out] rounded-sm border border-zinc-100 bg-white p-3 pb-6 shadow-elevated motion-reduce:animate-none">
          <PhotoStrip title={event.title} images={images} />
          <Dialog.Title className="mt-4 px-1 text-base font-medium leading-snug text-zinc-600">
            {event.title}
          </Dialog.Title>
          <p className="mt-1 flex justify-between gap-4 px-1 text-sm text-zinc-400">
            <span>
              {[formatEventDate(event.date), event.location].filter(Boolean).join(" • ")}
            </span>
            <a
              href={`https://luma.com/${event.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={clsx(INLINE_LINK_CLASS, "shrink-0")}
            >
              View on Luma
            </a>
          </p>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  );
}

function PhotoStrip({ title, images }: { title: string; images: string[] }) {
  const stripRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const goTo = (index: number) => {
    const strip = stripRef.current;
    if (!strip) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    strip.scrollTo({
      left: index * strip.clientWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <div className="relative">
      <div
        ref={stripRef}
        tabIndex={images.length > 1 ? 0 : undefined}
        role="group"
        aria-label={`${title} photos`}
        onScroll={({ currentTarget }) =>
          setActive(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth))
        }
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          goTo(active + (e.key === "ArrowRight" ? 1 : -1));
        }}
        className="scrollbar-hide flex snap-x snap-mandatory overflow-x-auto rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
      >
        {images.map((src, index) => (
          <ShimmerImage
            key={src}
            src={eventImageUrl(src, 1200)}
            alt={index === 0 ? `${title} cover` : `${title}, photo ${index}`}
            loading="eager"
            className="h-full w-full object-contain"
            wrapperClassName="aspect-square w-full shrink-0 snap-center bg-zinc-50"
          />
        ))}
      </div>
      {images.length > 1 && (
        <div className="mt-2 flex items-center justify-center gap-2 text-zinc-400">
          <button
            type="button"
            aria-label="Previous photo"
            disabled={active === 0}
            onClick={() => goTo(active - 1)}
            className={ghostIconButtonClass("sm", "disabled:opacity-30")}
          >
            <Chevron size={iconSize("sm")} direction="left" />
          </button>
          <span className="text-sm tabular-nums" aria-live="polite">
            {active + 1} / {images.length}
          </span>
          <button
            type="button"
            aria-label="Next photo"
            disabled={active === images.length - 1}
            onClick={() => goTo(active + 1)}
            className={ghostIconButtonClass("sm", "disabled:opacity-30")}
          >
            <Chevron size={iconSize("sm")} />
          </button>
        </div>
      )}
    </div>
  );
}
