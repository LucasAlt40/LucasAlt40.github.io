import { test } from "node:test";
import assert from "node:assert/strict";
import { content } from "../src/data/content.js";

const shape = (value) => {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map((key) => [key, shape(value[key])]));
  return typeof value;
};

test("PT e EN têm exatamente a mesma estrutura", () => {
  assert.deepEqual(shape(content.en), shape(content.pt));
});

test("datas da experiência estão em ISO (AAAA-MM)", () => {
  for (const job of content.pt.experience) {
    assert.match(job.start, /^\d{4}-\d{2}$/);
    if (job.end) assert.match(job.end, /^\d{4}-\d{2}$/);
  }
});
