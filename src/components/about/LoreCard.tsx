import clsx from "clsx";
import { ArrowUpRight } from "../icons/ArrowUpRight";
import ShimmerImage from "../shared/ShimmerImage";

export type LoreCardData = {
  id: string;
  /** Image source for the card */
  imageSrc?: string;
  /** Responsive srcset so retina screens get a sharp image */
  imageSrcSet?: string;
  /** Background color for the image placeholder (default: zinc-200) */
  imageBackground?: string;
  /** Main headline text */
  headline: string;
  /** Date or secondary text */
  date?: string;
  /** Description text */
  description?: string;
  /** Optional link URL */
  link?: string;
};

type LoreCardProps = {
  className?: string;
  data: LoreCardData;
  onClick?: () => void;
};

/**
 * LoreCard - A card component for displaying stories/experiences
 * with an image, headline, date, and description.
 * Stacked on mobile, image beside text on desktop.
 * Arrow appears on hover anywhere on the card.
 * Designed for Sanity CMS integration.
 */
export default function LoreCard({ className, data, onClick }: LoreCardProps) {
  const hasImage = !!data.imageSrc;
  const bgColor = data.imageBackground;

  const sharedClassName = clsx(
    "group flex w-full flex-col items-start text-left md:flex-row md:gap-6",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2",
    className
  );

  const content = (
    <>
      {/* Image */}
      <div className="relative aspect-[373/200] w-full shrink-0 md:w-[45%] rounded-2xl sm:rounded-3xl">
        {hasImage ? (
          <ShimmerImage
            src={data.imageSrc}
            srcSet={data.imageSrcSet}
            sizes="(min-width: 768px) 33vw, 100vw"
            alt={data.headline}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[0.99]"
            loading="lazy"
            rounded="rounded-2xl sm:rounded-3xl"
            wrapperClassName="absolute inset-0 h-full w-full"
          />
        ) : (
          <div
            className={clsx(
              "h-full w-full transition-transform duration-200 ease-out group-hover:scale-[0.99]",
              !bgColor && "bg-zinc-200"
            )}
            style={bgColor ? { backgroundColor: bgColor } : undefined}
          />
        )}
      </div>

      {/* Caption */}
      <div className="flex w-full flex-col font-['Michelle',sans-serif] max-md:px-1 max-md:pt-2 text-base tracking-[0.005em] leading-tight">
        {/* Headline row with arrow */}
        <div className="flex w-full items-center justify-between">
          <span className="text-zinc-600 text-base font-medium leading-normal">
            {data.headline}
            {/* Desktop shows the date beside the timeline instead */}
            {data.date && <span className="text-zinc-400 text-base font-normal md:sr-only"> • {data.date}</span>}
          </span>
          {/* Arrow - hidden on mobile, hover on desktop */}
          <span className="hidden text-zinc-700 text-sm opacity-0 transition-opacity duration-200 ease-out md:inline md:group-hover:opacity-100">
            <ArrowUpRight />
          </span>
        </div>
        {/* Description */}
        {data.description && (
          <p className="whitespace-pre-wrap max-md:pt-1 pt-0.5 font-normal text-base tracking-[0.005em] leading-normal max-md:leading-snug text-zinc-400">{data.description}</p>
        )}
      </div>
    </>
  );

  // Use anchor tag for external links to avoid about:blank flash
  if (data.link) {
    return (
      <a
        href={data.link}
        target="_blank"
        rel="noopener noreferrer"
        className={sharedClassName}
      >
        {content}
      </a>
    );
  }

  // Fallback to button for onClick handlers
  return (
    <button
      onClick={onClick}
      className={sharedClassName}
    >
      {content}
    </button>
  );
}
