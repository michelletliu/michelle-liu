import { useEffect, useState } from "react";
import { client } from "../../sanity/client";
import { EVENT_PHOTOS_QUERY } from "../../sanity/queries";
import type { EventPhotos } from "../../sanity/types";
import { photosBySlug, type PhotosBySlug } from "./eventPhotos";

// Shared by every grid on the page
let request: Promise<PhotosBySlug> | undefined;

function loadEventPhotos(): Promise<PhotosBySlug> {
  request ??= client
    .fetch<EventPhotos[]>(EVENT_PHOTOS_QUERY)
    .then(photosBySlug)
    .catch((err) => {
      console.error("Error fetching event photos:", err);
      request = undefined;
      return {};
    });
  return request;
}

/** Event photos from Sanity, keyed by Luma slug. Empty until loaded. */
export function useEventPhotos(): PhotosBySlug {
  const [photos, setPhotos] = useState<PhotosBySlug>({});

  useEffect(() => {
    void loadEventPhotos().then(setPhotos);
  }, []);

  return photos;
}
