import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import clsx from "clsx";
import { Close } from "../icons/Close";
import { ghostIconButtonClass } from "../shared/ghostIconButton";
import { INLINE_LINK_CLASS } from "../shared/inlineLink";
import ShimmerImage from "../shared/ShimmerImage";
import { eventImageUrl, formatEventDate, type LumaEvent } from "./events";

const FADE =
  "data-[state=open]:animate-[overlayFadeIn_200ms_ease-out] data-[state=closed]:animate-[overlayFadeOut_200ms_ease-in_forwards]";
const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
const PHOTO_TILTS = [-4, 3, -2, 5, -3, 2];

type EventPostProps = {
  event: LumaEvent;
  /** Cover first */
  images: string[];
  /** The polaroid that was clicked; the post grows out of it */
  triggerRef: RefObject<HTMLElement | null>;
};

/** Opened polaroid, with its photos fanned out from underneath. */
export default function EventPost({ event, images, triggerRef }: EventPostProps) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay
        className={clsx(
          "fixed inset-0 z-[99999] overflow-y-auto overflow-x-hidden bg-zinc-100/95",
          FADE,
        )}
      >
        <div className="flex min-h-full items-center justify-center px-6 py-16">
          <Dialog.Content aria-describedby={undefined} className="focus:outline-none">
            <Dialog.Close
              className={ghostIconButtonClass("sm", "fixed right-4 top-4 z-20 text-zinc-500")}
              aria-label="Close event"
            >
              <Close size="12px" />
            </Dialog.Close>
            <PolaroidStack event={event} images={images} triggerRef={triggerRef} />
          </Dialog.Content>
        </div>
      </Dialog.Overlay>
    </Dialog.Portal>
  );
}

function PolaroidStack({ event, images, triggerRef }: EventPostProps) {
  const mainRef = useRef<HTMLDivElement>(null);
  const photosRef = useRef<HTMLDivElement>(null);
  // Picking a photo swaps it with the cover, so every image stays on screen
  const [mainIndex, setMainIndex] = useState(0);
  const photoCount = images.length - 1;

  useLayoutEffect(() => {
    const main = mainRef.current;
    if (!main || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Photos wait under the main polaroid until it lands, then slide out
    const animations = [...(photosRef.current?.children ?? [])].map((photo, index) =>
      photo.animate(
        [
          { transform: offsetTo(photo, main), opacity: 0 },
          { opacity: 1, offset: 0.1 },
          {},
        ],
        { duration: 700, delay: 280 + index * 60, easing: EASE_OUT, fill: "backwards" },
      ),
    );
    if (triggerRef.current) {
      const scale = triggerRef.current.offsetWidth / main.offsetWidth;
      animations.push(
        main.animate(
          [{ transform: `${offsetTo(main, triggerRef.current)} scale(${scale})` }, {}],
          { duration: 450, easing: EASE_OUT },
        ),
      );
    }
    return () => animations.forEach((animation) => animation.cancel());
  }, [triggerRef]);

  return (
    <div className="flex flex-col items-center gap-10 md:flex-row md:items-start md:gap-12">
      <div
        ref={mainRef}
        className="z-10 w-[min(80vw,24rem)] shrink-0 rounded-sm border border-zinc-100 bg-white p-3 pb-6 shadow-elevated md:sticky md:top-16 md:w-[min(36vw,60vh)]"
      >
        {/* Already loaded by the polaroid it came from, so no shimmer */}
        <img
          src={eventImageUrl(images[mainIndex])}
          alt={mainIndex === 0 ? `${event.title} cover` : `${event.title}, photo ${mainIndex}`}
          className="aspect-square w-full rounded-sm bg-zinc-50 object-contain"
        />
        <Dialog.Title className="mt-4 px-1 text-base font-medium leading-snug text-zinc-600">
          {event.title}
        </Dialog.Title>
        <p className="mt-1 flex justify-between gap-4 px-1 text-sm text-zinc-400">
          <span>{[formatEventDate(event.date), event.location].filter(Boolean).join(" • ")}</span>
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
      {photoCount > 0 && (
        <div
          ref={photosRef}
          className={clsx(
            "grid w-[min(84vw,26rem)] md:w-[min(44vw,40rem)]",
            photoCount > 4 ? "grid-cols-3" : "grid-cols-2",
          )}
        >
          {images.slice(1).map((image, index) => {
            const isMain = mainIndex === index + 1;
            return (
              <div key={image} className="relative hover:z-10 focus-within:z-10">
                <button
                  type="button"
                  aria-label={isMain ? "Show cover" : `Show photo ${index + 1}`}
                  onClick={() => setMainIndex(isMain ? 0 : index + 1)}
                  className="-mx-1 block w-[calc(100%+0.5rem)] cursor-pointer rounded-sm border border-zinc-100 bg-white p-1.5 pb-5 shadow-media transition-transform duration-200 ease-out hover:scale-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 md:p-2 md:pb-7"
                  style={{ rotate: `${PHOTO_TILTS[index % PHOTO_TILTS.length]}deg` }}
                >
                  <ShimmerImage
                    src={eventImageUrl(isMain ? images[0] : image)}
                    alt=""
                    loading="eager"
                    className="h-full w-full object-cover"
                    rounded="rounded-sm"
                    wrapperClassName="aspect-square w-full overflow-hidden"
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Translation that puts the center of one element over another's. */
function offsetTo(from: Element, to: Element): string {
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const x = b.left + b.width / 2 - (a.left + a.width / 2);
  const y = b.top + b.height / 2 - (a.top + a.height / 2);
  return `translate(${x}px, ${y}px)`;
}
