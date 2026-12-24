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

/** Photos from the day, keyed by Luma slug. Shown right after the cover. */
const EVENT_PHOTOS: Record<string, string[]> = {
  jqwzas3v: [`${SANITY_IMAGES}/8694a4b75725e34ecc4feb546c2f87db8a9f8ba7-1080x1630.png`],
  "0ohcjbce": [`${SANITY_IMAGES}/1e1769d2ab75ed2284a808968755d841780f904d-1080x1350.png`],
};

/** Newest first. Refresh with `node scripts/sync-luma-events.js`. */
export const EVENTS: LumaEvent[] = (snapshot as LumaEvent[]).map((event) => ({
  ...event,
  photos: [...(EVENT_PHOTOS[event.slug] ?? []), ...event.photos],
}));

export function eventImageUrl(src: string, width: number): string {
  if (src.startsWith(SANITY_IMAGES)) return `${src}?w=${width}&auto=format&q=75`;
  // Luma's resizer rejects GIFs
  if (src.endsWith(".gif")) return src;
  return src.replace(
    "https://images.lumacdn.com/",
    `https://images.lumacdn.com/cdn-cgi/image/format=auto,fit=scale-down,quality=75,width=${width}/`,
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
