export type Event = {slug: string; title: string; date: string}
export type Photo = {
  file: string
  /** Subfolder the photo sits in, if any */
  folder?: string
  /** Local time it was taken, YYYY-MM-DD HH:MM:SS */
  taken?: string
}

const LATE_NIGHT_ENDS = 5

/** The evening a photo belongs to: 1am still counts as the night before. */
export function eventDay(taken: string): string {
  const [date, time] = taken.split(' ')
  if (Number(time.slice(0, 2)) >= LATE_NIGHT_ENDS) return date
  const day = new Date(`${date}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() - 1)
  return day.toISOString().slice(0, 10)
}

/**
 * Matches photos to events. A subfolder named after an event's Luma slug wins;
 * otherwise the date taken decides, as long as only one event was on that day.
 */
export function matchPhotos(photos: Photo[], events: Event[]) {
  const matched = new Map<Event, Photo[]>()
  const unmatched: {photo: Photo; reason: string}[] = []

  for (const photo of photos) {
    const day = photo.taken && eventDay(photo.taken)
    const byFolder = events.filter(({slug}) => slug === photo.folder)
    const candidates = byFolder.length ? byFolder : events.filter(({date}) => date === day)

    if (candidates.length === 1) {
      matched.set(candidates[0], [...(matched.get(candidates[0]) ?? []), photo])
    } else if (candidates.length > 1) {
      const slugs = candidates.map(({slug, title}) => `${slug} (${title})`).join(' or ')
      unmatched.push({photo, reason: `two events on ${day}: ${slugs}`})
    } else {
      unmatched.push({photo, reason: day ? `no event on ${day}` : 'no date in the photo'})
    }
  }
  return {matched, unmatched}
}
