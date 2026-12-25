import { useEffect, useState } from "react";
import { client } from "../../sanity/client";
import { getCachedData, setCachedData } from "../../sanity/preload";
import { EVENT_PHOTOS_QUERY } from "../../sanity/queries";
import type { EventPhotos } from "../../sanity/types";
import { photosBySlug, type PhotosBySlug } from "./eventPhotos";

const CACHE_KEY = "events:photos";

/** Event photos from Sanity, keyed by Luma slug. Empty until loaded. */
export function useEventPhotos(): PhotosBySlug {
  const [photos, setPhotos] = useState<PhotosBySlug>({});

  useEffect(() => {
    async function fetchPhotos() {
      try {
        const cached = getCachedData<EventPhotos[]>(CACHE_KEY);
        const docs = cached ?? (await client.fetch<EventPhotos[]>(EVENT_PHOTOS_QUERY));
        if (!cached) setCachedData(CACHE_KEY, docs);
        setPhotos(photosBySlug(docs));
      } catch (err) {
        console.error("Error fetching event photos:", err);
      }
    }

    fetchPhotos();
  }, []);

  return photos;
}
