#!/usr/bin/env node

/**
 * Snapshots the public events Michelle hosts on Luma into
 * src/components/events/events.json (cover + images from each event page).
 *
 * Usage: node scripts/sync-luma-events.js
 */

const fs = require("node:fs");
const path = require("node:path");

const API = "https://api.luma.com";
const LUMA_USER_ID = "usr-dceHplO2YpQeh0S";
const BATCH_SIZE = 6;
const OUTPUT = path.join(__dirname, "../src/components/events/events.json");

async function getJson(pathname, params) {
  const response = await fetch(`${API}${pathname}?${new URLSearchParams(params)}`);
  if (!response.ok) throw new Error(`${pathname} failed: ${response.status}`);
  return response.json();
}

async function fetchHostedEvents(period) {
  const events = [];
  let cursor;
  do {
    const page = await getJson("/user/profile/events-hosting", {
      user_api_id: LUMA_USER_ID,
      period,
      pagination_limit: "50",
      ...(cursor && { pagination_cursor: cursor }),
    });
    events.push(...page.entries.map((entry) => entry.event));
    cursor = page.has_more ? page.next_cursor : undefined;
  } while (cursor);
  return events;
}

function collectImages(node) {
  if (!node) return [];
  const own = node.type === "image" && node.attrs?.src ? [node.attrs.src] : [];
  return [...own, ...(node.content ?? []).flatMap(collectImages)];
}

/** Drop Luma's resize prefix so the site can request its own sizes. */
const originalImage = (url) => url.replace(/cdn-cgi\/image\/[^/]+\//, "");

const localDate = (event) =>
  new Date(event.start_at).toLocaleDateString("en-CA", { timeZone: event.timezone });

function eventLocation({ location_type, geo_address_info: address }) {
  if (location_type !== "offline") return "Online";
  return address?.city;
}

async function toSnapshot(event) {
  const { description_mirror } = await getJson("/event/get", {
    event_api_id: event.api_id,
  });
  const location = eventLocation(event);
  return {
    slug: event.url,
    title: event.name.trim(),
    date: localDate(event),
    ...(location && { location }),
    cover: originalImage(event.cover_url),
    photos: collectImages(description_mirror).map(originalImage),
  };
}

async function main() {
  const hosted = (
    await Promise.all(["future", "past"].map(fetchHostedEvents))
  ).flat();
  const unique = [...new Map(hosted.map((event) => [event.api_id, event])).values()]
    .filter((event) => event.visibility === "public")
    .sort((a, b) => b.start_at.localeCompare(a.start_at));

  const events = [];
  for (let i = 0; i < unique.length; i += BATCH_SIZE) {
    events.push(...(await Promise.all(unique.slice(i, i + BATCH_SIZE).map(toSnapshot))));
  }

  if (events.length === 0) throw new Error("Luma returned no events; keeping the snapshot");
  fs.writeFileSync(OUTPUT, `${JSON.stringify(events, null, 2)}\n`);
  console.log(`Wrote ${events.length} events`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
