import clsx from "clsx";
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
 * LoreTimeline sets --card-scale, --image-opacity and --text-opacity to
 * fade and size it.
 * Designed for Sanity CMS integration.
 */
export default function LoreCard({ className, data, onClick }: LoreCardProps) {
  const hasImage = !!data.imageSrc;
  const bgColor = data.imageBackground;

  const sharedClassName = clsx(
    "group flex w-full flex-col items-start text-left md:flex-row md:items-center md:gap-4 lg:gap-6",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2",
    className
  );

  const content = (
    <>
      {/* Image */}
      <div className="pointer-events-auto relative aspect-[373/200] w-64 shrink-0 origin-left scale-[var(--card-scale,1)] rounded-2xl sm:rounded-3xl md:w-72">
        <div className="h-full w-full opacity-[var(--image-opacity,1)]">
          {hasImage ? (
            <ShimmerImage
              src={data.imageSrc}
              srcSet={data.imageSrcSet}
              sizes="288px"
              alt={data.headline}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
              loading="lazy"
              rounded="rounded-2xl sm:rounded-3xl"
              wrapperClassName="absolute inset-0 h-full w-full"
            />
          ) : (
            <div
              className={clsx(
                "h-full w-full transition-transform duration-200 ease-out group-hover:scale-[1.03]",
                !bgColor && "bg-zinc-200"
              )}
              style={bgColor ? { backgroundColor: bgColor } : undefined}
            />
          )}
        </div>
      </div>

      {/* Caption */}
      <div className="flex w-fit flex-col pointer-events-auto opacity-[var(--text-opacity,1)] font-['Michelle',sans-serif] max-md:px-1 max-md:pt-2 text-base tracking-[0.005em] leading-tight">
        {/* Headline */}
        <div>
          <span className="text-zinc-600 text-base font-medium leading-normal md:whitespace-nowrap">
            {data.headline}
            {/* Desktop shows the date beside the timeline instead */}
            {data.date && <span className="text-zinc-400 text-base font-normal md:sr-only"> • {data.date}</span>}
          </span>
        </div>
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
