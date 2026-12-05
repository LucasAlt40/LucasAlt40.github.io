import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDuration, formatYearMonth, monthsBetween } from "../src/lib/dates.js";

test("monthsBetween conta os dois meses das pontas", () => {
  assert.equal(monthsBetween("2021-11", "2023-07"), 21);
  assert.equal(monthsBetween("2026-09", "2026-09"), 1);
});

test("monthsBetween usa hoje quando não há fim", () => {
  assert.equal(monthsBetween("2026-09", null, new Date(2026, 11, 4)), 4);
});

test("formatDuration nos dois idiomas", () => {
  assert.equal(formatDuration(21, "pt"), "1 ano e 9 meses");
  assert.equal(formatDuration(4, "pt"), "4 meses");
  assert.equal(formatDuration(12, "pt"), "1 ano");
  assert.equal(formatDuration(17, "en"), "1 yr 5 mos");
});

test("formatYearMonth", () => {
  assert.equal(formatYearMonth("2026-09", "en"), "Sep 2026");
});
