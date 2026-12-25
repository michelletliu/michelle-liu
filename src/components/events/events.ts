import snapshot from "./events.json";

export type LumaEvent = {
  /** Path on luma.com */
  slug: string;
  title: string;
  /** Local calendar date, YYYY-MM-DD */
  date: string;
  location?: string;
  cover: string;
  photos: string[];
};

const SANITY_IMAGES = "https://cdn.sanity.io/images/am3v0x1c/production";

/** Shown until the event has photos of its own in Sanity (`eventPhotos`). */
export const FALLBACK_PHOTOS: Record<string, string[]> = {
  jqwzas3v: [`${SANITY_IMAGES}/8694a4b75725e34ecc4feb546c2f87db8a9f8ba7-1080x1630.png`],
  "0ohcjbce": [`${SANITY_IMAGES}/1e1769d2ab75ed2284a808968755d841780f904d-1080x1350.png`],
};

/** Newest first. Refresh with `node scripts/sync-luma-events.js`. */
export const EVENTS: LumaEvent[] = snapshot;

const SHOW_PLACEHOLDERS =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_VERCEL_ENV === "preview";

/** Tops an event up to 6 photos with random ones. Never on the live site. */
export function withPlaceholders(slug: string, photos: string[]): string[] {
  if (!SHOW_PLACEHOLDERS) return photos;
  const missing = Math.max(0, 6 - photos.length);
  return [
    ...photos,
    ...Array.from({ length: missing }, (_, i) => `https://picsum.photos/seed/${slug}-${i}/800`),
  ];
}

/** One size everywhere, so an opened polaroid reuses the image already on screen. */
const IMAGE_WIDTH = 800;

export function eventImageUrl(src: string): string {
  if (src.startsWith(SANITY_IMAGES)) return `${src}?w=${IMAGE_WIDTH}&auto=format&q=75`;
  // Luma's resizer rejects GIFs
  if (src.endsWith(".gif")) return src;
  return src.replace(
    "https://images.lumacdn.com/",
    `https://images.lumacdn.com/cdn-cgi/image/format=auto,fit=scale-down,quality=75,width=${IMAGE_WIDTH}/`,
  );
}

export function formatEventDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
