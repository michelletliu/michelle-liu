import type { LumaEvent } from "./events";

export const ALL = "all";

export type EventFilters = { place: string; type: string; year: string };

const METRO: Record<string, string> = {
  Brooklyn: "New York",
  "Santa Monica": "Los Angeles",
  "West Hollywood": "Los Angeles",
};

/** First match wins; anything else is a social. */
const TYPE_RULES: [string, RegExp][] = [
  ["Dinners", /dinner|gala/i],
  ["Workshops", /workshop|intro to|101|design jam|tools for builders/i],
  ["Talks", /fireside|panel|q&a|career|branding|kickoff|decoded|build your brand/i],
  ["Coworking", /^sundays|sundays in la|cowork|work session|caf[eé]|cozy/i],
];

export function eventType(title: string): string {
  return TYPE_RULES.find(([, pattern]) => pattern.test(title))?.[0] ?? "Socials";
}

const FACETS: Record<keyof EventFilters, (event: LumaEvent) => string | undefined> = {
  place: ({ location }) => location && (METRO[location] ?? location),
  type: ({ title }) => eventType(title),
  year: ({ date }) => date.slice(0, 4),
};
const FACET_KEYS = Object.keys(FACETS) as (keyof EventFilters)[];

export function filterEvents(events: LumaEvent[], filters: Partial<EventFilters>): LumaEvent[] {
  return events.filter((event) =>
    FACET_KEYS.every((key) => {
      const wanted = filters[key] ?? ALL;
      return wanted === ALL || FACETS[key](event) === wanted;
    }),
  );
}

/** Choices for one filter, counted against the others so none leads to an empty page. */
export function facetOptions(
  events: LumaEvent[],
  filters: EventFilters,
  key: keyof EventFilters,
  allLabel: string,
) {
  const matching = filterEvents(events, { ...filters, [key]: ALL });
  const counts = new Map<string, number>();
  for (const event of matching) {
    const value = FACETS[key](event);
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const sorted = [...counts].sort(([a, countA], [b, countB]) =>
    key === "year" ? b.localeCompare(a) : countB - countA,
  );
  return [
    { value: ALL, label: allLabel, count: matching.length },
    ...sorted.map(([value, count]) => ({ value, label: value, count })),
  ];
}

/** Newest year first, as long as the events are. */
export function groupByYear(events: LumaEvent[]): [string, LumaEvent[]][] {
  const years = new Map<string, LumaEvent[]>();
  for (const event of events) {
    const year = event.date.slice(0, 4);
    years.set(year, [...(years.get(year) ?? []), event]);
  }
  return [...years];
}
