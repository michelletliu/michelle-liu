import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { booksForShelf, parseShelfParam } from "@/components/library/sortBooks";
import type { Book } from "@/components/library/types";
import { client } from "@/sanity/client";

const WIDTH = 1200;
const HEIGHT = 630;
const COVER_COUNT = 5;
const COVER_HEIGHT = 310;
const COVER_MAX_WIDTH = 212;
const GAP = 24;
const BACKGROUND = "#fafafa";
const COVER_TIMEOUT_MS = 6000;

// Same order as SHELF_BOOKS_QUERY, so the preview matches the page.
const COVERS_QUERY = `
  *[_type == "shelfItem" && isPublished == true && mediaType == "book"] | order(isLibraryFavorite desc, year desc, order asc) {
    "id": _id,
    title,
    year,
    "isFavorite": isLibraryFavorite,
    isYearFavorite,
    dateRead,
    "coverImage": coalesce(cover.asset->url + "?h=620&fit=max", externalCoverUrl)
  }
`;

async function loadCover(url: string) {
  try {
    const response = await fetch(url, {
      cache: "force-cache", // Link crawlers give up quickly, so don't refetch covers.
      signal: AbortSignal.timeout(COVER_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const source = Buffer.from(await response.arrayBuffer());
    // Cover hosts answer with a 1px placeholder when they have no art.
    const { width = 0 } = await sharp(source).metadata();
    if (width < 50) return null;

    const { data, info } = await sharp(source)
      .resize({ width: COVER_MAX_WIDTH, height: COVER_HEIGHT, fit: "inside" })
      .png()
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const { shelf, topOnly } = parseShelfParam(request.nextUrl.searchParams.get("shelf"));

  try {
    const books = await client.fetch<Book[]>(COVERS_QUERY);
    let shelfBooks = booksForShelf(books, shelf);
    if (shelfBooks.length === 0) shelfBooks = booksForShelf(books, "favorites");
    const topPicks = shelfBooks.filter((book) => book.isYearFavorite);
    if (topOnly && topPicks.length > 0) shelfBooks = topPicks;

    // A few spares, in case some covers fail to load.
    const candidates = shelfBooks.filter((book) => book.coverImage).slice(0, COVER_COUNT + 3);
    const covers = (await Promise.all(candidates.map((book) => loadCover(book.coverImage))))
      .filter((cover) => cover !== null)
      .slice(0, COVER_COUNT);
    if (covers.length === 0) throw new Error(`No covers loaded for shelf "${shelf}"`);

    const rowWidth =
      covers.reduce((total, cover) => total + cover.width, 0) + GAP * (covers.length - 1);
    const baseline = Math.round((HEIGHT + COVER_HEIGHT) / 2);
    let left = Math.round((WIDTH - rowWidth) / 2);
    const placed = covers.map((cover) => {
      const position = { left, top: baseline - cover.height };
      left += cover.width + GAP;
      return { ...cover, ...position };
    });

    const shadows = placed
      .map(
        ({ left: x, top: y, width, height }) =>
          `<rect x="${x}" y="${y + 8}" width="${width}" height="${height}" fill="#000" fill-opacity="0.22"/>`,
      )
      .join("");
    const shadowLayer = await sharp(
      Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">${shadows}</svg>`),
    )
      .blur(10)
      .png()
      .toBuffer();

    const image = await sharp({
      create: { width: WIDTH, height: HEIGHT, channels: 3, background: BACKGROUND },
    })
      .composite([
        { input: shadowLayer, left: 0, top: 0 },
        ...placed.map((cover) => ({ input: cover.data, left: cover.left, top: cover.top })),
      ])
      .jpeg({ quality: 85 })
      .toBuffer();

    // Retry soon if some covers were too slow to make it in.
    const isComplete = covers.length === Math.min(COVER_COUNT, candidates.length);

    return new NextResponse(new Uint8Array(image), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": isComplete
          ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
          : "public, max-age=60, s-maxage=60",
      },
    });
  } catch (error) {
    console.error("[library-og] Failed to build preview image", error);
    return NextResponse.redirect(new URL("/og-image.jpg?v=6", request.url), 302);
  }
}
