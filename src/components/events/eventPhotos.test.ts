import assert from "node:assert/strict";
import test from "node:test";
import { photosBySlug } from "./eventPhotos.ts";

test("photosBySlug reads the slug from any public Luma link", () => {
  assert.deepEqual(
    photosBySlug([
      { lumaUrl: "https://luma.com/abc", photos: ["1.jpg"] },
      { lumaUrl: "https://lu.ma/def/?utm_source=x", photos: ["2.jpg"] },
    ]),
    { abc: ["1.jpg"], def: ["2.jpg"] },
  );
});

test("photosBySlug merges documents for one event without repeating a photo", () => {
  assert.deepEqual(
    photosBySlug([
      { lumaUrl: "https://luma.com/abc", photos: ["1.jpg", "2.jpg"] },
      { lumaUrl: "https://luma.com/abc", photos: ["2.jpg", "3.jpg"] },
    ]),
    { abc: ["1.jpg", "2.jpg", "3.jpg"] },
  );
});

test("photosBySlug skips documents with no photos yet", () => {
  assert.deepEqual(photosBySlug([{ lumaUrl: "https://luma.com/abc", photos: null }]), {});
});
