import type { Metadata } from "next";
import { formatShelfParam, parseShelfParam } from "./sortBooks.ts";

/** Link preview tags for the library, specific to the shelf in ?shelf=. */
export function libraryMetadata(path: string, shelfParam?: string | string[]): Metadata {
  const { shelf, topOnly } = parseShelfParam(
    (Array.isArray(shelfParam) ? shelfParam[0] : shelfParam) ?? null,
  );
  const param = formatShelfParam(shelf, topOnly);
  const query = param ? `?shelf=${param}` : "";
  const isYear = shelf !== "all" && shelf !== "favorites";

  const shelfLabel = topOnly ? (isYear ? `${shelf} top picks` : "top picks") : shelf;
  const title = param ? `library · shelf: ${shelfLabel}` : "library";

  let description = "Michelle Liu's favorite books.";
  if (topOnly) {
    description = `Michelle Liu's top book picks${isYear ? ` from ${shelf}` : ""}.`;
  } else if (isYear) {
    description = `Books Michelle Liu read in ${shelf}.`;
  } else if (shelf === "all") {
    description = "Every book on Michelle Liu's shelves.";
  }

  const image = { url: `/api/library-og${query}`, width: 1200, height: 630, alt: title };

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: `${path}${query}`,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      site: "@michelletliu",
      creator: "@michelletliu",
      title,
      description,
      images: [image],
    },
  };
}
