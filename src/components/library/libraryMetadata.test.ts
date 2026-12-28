import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { libraryMetadata } from "./libraryMetadata.ts";

const preview = (shelf?: string | string[]) => {
  const { title, openGraph } = libraryMetadata("/library", shelf);
  const [image] = openGraph?.images as { url: string }[];
  return { title, url: openGraph?.url, image: image.url };
};

describe("libraryMetadata", () => {
  it("names the shelf and points at its image", () => {
    assert.deepEqual(preview("2026"), {
      title: "library · shelf: 2026",
      url: "/library?shelf=2026",
      image: "/api/library-og?shelf=2026",
    });
  });

  it("names a year's top picks", () => {
    assert.equal(preview("2026-top-picks").title, "library · shelf: 2026 top picks");
    assert.equal(preview("top-picks").title, "library · shelf: top picks");
  });

  it("falls back to the plain library for missing or unknown shelves", () => {
    const plain = { title: "library", url: "/library", image: "/api/library-og" };
    assert.deepEqual(preview(), plain);
    assert.deepEqual(preview("<script>"), plain);
  });
});
