import type { EventPhotos } from "../../sanity/types";

export type PhotosBySlug = Record<string, string[]>;

/** Keys Sanity event photos by the Luma slug in each document's link. */
export function photosBySlug(docs: EventPhotos[]): PhotosBySlug {
  const bySlug: PhotosBySlug = {};
  for (const { lumaUrl, photos } of docs) {
    const slug = new URL(lumaUrl).pathname.split("/")[1];
    if (!slug || !photos?.length) continue;
    bySlug[slug] = [...new Set([...(bySlug[slug] ?? []), ...photos])];
  }
  return bySlug;
}
