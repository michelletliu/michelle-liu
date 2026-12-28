import type { Book } from "./types";

/**
 * Read ?shelf=: a year or "all", optionally narrowed to top picks
 * ("2026-top-picks", or "top-picks" for all years). Anything else is favorites.
 */
export function parseShelfParam(param: string | null): { shelf: string; topOnly: boolean } {
  const match = /^(?:(all|\d{4})|(?:(\d{4})-)?top-picks)$/.exec(param ?? "");
  if (!match) return { shelf: "favorites", topOnly: false };
  if (match[1]) return { shelf: match[1], topOnly: false };
  return { shelf: match[2] ?? "all", topOnly: true };
}

/** Value for ?shelf=, or null for the default favorites shelf. */
export function formatShelfParam(shelf: string, topOnly: boolean): string | null {
  if (shelf === "favorites") return null;
  if (!topOnly) return shelf;
  return shelf === "all" ? "top-picks" : `${shelf}-top-picks`;
}

export function booksForShelf(books: Book[], shelf: string): Book[] {
  if (shelf === "all") return books;
  if (shelf === "favorites") return books.filter((book) => book.isFavorite);

  return books
    .filter((book) => book.year === shelf)
    .map((book, index) => ({ book, index }))
    .sort((a, b) => {
      if (!a.book.dateRead && !b.book.dateRead) return a.index - b.index;
      if (!a.book.dateRead) return 1;
      if (!b.book.dateRead) return -1;

      return (
        b.book.dateRead.localeCompare(a.book.dateRead) ||
        a.index - b.index
      );
    })
    .map(({ book }) => book);
}
