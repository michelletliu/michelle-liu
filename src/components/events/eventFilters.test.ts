import assert from "node:assert/strict";
import test from "node:test";
import { ALL, eventType, facetOptions, filterEvents, groupByYear } from "./eventFilters.ts";

const event = (slug: string, title: string, date: string, location?: string) => ({
  slug, title, date, location, cover: "", photos: [],
});
const EVENTS = [
  event("a", "design dinner", "2026-10-14", "Brooklyn"),
  event("b", "sundays in la: may 3", "2026-05-03", "Los Angeles"),
  event("c", "game night.", "2025-06-26", "New York"),
  event("d", "Fireside Chat", "2025-02-10"),
];
const NONE = { place: ALL, type: ALL, year: ALL };
const slugs = (events: { slug: string }[]) => events.map(({ slug }) => slug);

test("eventType sorts titles into types", () => {
  assert.equal(eventType("Sundays x Rho: LA Founders Dinner"), "Dinners");
  assert.equal(eventType("Figma Make Workshop"), "Workshops");
  assert.equal(eventType("Navigating Careers in Product Panel"), "Talks");
  assert.equal(eventType("figma x sundays in la: nov 21"), "Coworking");
  assert.equal(eventType("studiowarming"), "Socials");
});

test("filterEvents groups nearby cities and combines filters", () => {
  assert.deepEqual(slugs(filterEvents(EVENTS, { place: "New York" })), ["a", "c"]);
  assert.deepEqual(slugs(filterEvents(EVENTS, { place: "New York", year: "2025" })), ["c"]);
  assert.equal(filterEvents(EVENTS, NONE).length, 4);
});

test("facetOptions only offers choices that match the other filters", () => {
  assert.deepEqual(facetOptions(EVENTS, { ...NONE, year: "2026" }, "place", "all places"), [
    { value: ALL, label: "all places", count: 2 },
    { value: "New York", label: "New York", count: 1 },
    { value: "Los Angeles", label: "Los Angeles", count: 1 },
  ]);
});

test("groupByYear keeps newest first", () => {
  assert.deepEqual(
    groupByYear(EVENTS).map(([year, events]) => [year, slugs(events)]),
    [["2026", ["a", "b"]], ["2025", ["c", "d"]]],
  );
});
