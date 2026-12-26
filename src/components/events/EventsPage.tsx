"use client";

import { useState } from "react";
import { useHeroAnimation } from "../../hooks/useHeroAnimation";
import Footer from "../layout/Footer";
import NavigationTabs from "../layout/NavigationTabs";
import PageHeader from "../layout/PageHeader";
import { FilterDropdown } from "../shared/FilterDropdown";
import SectionHeading from "../shared/SectionHeading";
import { ALL, facetOptions, filterEvents, groupByYear, type EventFilters } from "./eventFilters";
import { EVENTS } from "./events";
import EventsGrid from "./EventsGrid";

const FILTERS: { key: keyof EventFilters; allLabel: string }[] = [
  { key: "place", allLabel: "all places" },
  { key: "type", allLabel: "all types" },
  { key: "year", allLabel: "all years" },
];

export default function EventsPage() {
  const heroAnimationPlayed = useHeroAnimation();
  const [filters, setFilters] = useState<EventFilters>({ place: ALL, type: ALL, year: ALL });

  return (
    <div className="bg-white flex flex-col items-center relative size-full min-h-screen">
      <PageHeader variant="events" heroAnimationPlayed={heroAnimationPlayed}>
        <p>Bringing good people together,</p>
        <p>one polaroid at a time.</p>
      </PageHeader>
      <NavigationTabs heroAnimationPlayed={heroAnimationPlayed} />
      <main className="flex w-full flex-col gap-12 px-16 pt-4 pb-16 max-md:px-6">
        <div className="relative z-20 flex flex-wrap gap-x-6 gap-y-2">
          {FILTERS.map(({ key, allLabel }) => (
            <FilterDropdown
              key={key}
              options={facetOptions(EVENTS, filters, key, allLabel)}
              activeValue={filters[key]}
              onChange={(value) => setFilters((current) => ({ ...current, [key]: value }))}
            />
          ))}
        </div>
        {groupByYear(filterEvents(EVENTS, filters)).map(([year, events]) => (
          <section key={year} className="flex flex-col gap-6">
            <SectionHeading title={year} />
            <EventsGrid events={events} className="lg:grid-cols-4" />
          </section>
        ))}
      </main>
      <Footer />
    </div>
  );
}
