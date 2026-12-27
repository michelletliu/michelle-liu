import type { SanityImage } from '../../sanity/types';

export interface Book {
  id: string;
  title: string;
  author: string;
  coverImage: string;
  rating: number;
  year?: string;
  isFavorite?: boolean;
  isYearFavorite?: boolean;
  goodreadsUrl?: string;
  review?: string;
  dateRead?: string;
  dateStarted?: string;
  dateFinished?: string;
}

// Raw Sanity book data structure (legacy - uses book schema)
export interface SanityBookData {
  _id: string;
  title: string;
  author: string;
  coverImage?: SanityImage;
  coverUrl?: string;
  rating: number;
  shelf: string;
  dateStarted?: string;
  dateFinished?: string;
  review?: string;
  goodreadsUrl?: string;
}

// Raw Sanity shelfItem data structure (for books from shelfItem schema)
export interface ShelfBookData {
  _id: string;
  title: string;
  author?: string;
  cover?: SanityImage;
  externalCoverUrl?: string;
  rating?: number;
  year?: string;
  isLibraryFavorite?: boolean;
  isYearFavorite?: boolean;
  goodreadsUrl?: string;
  review?: string;
  dateRead?: string;
  dateStarted?: string;
  dateFinished?: string;
}
