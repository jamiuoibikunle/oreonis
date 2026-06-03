import { expect, test } from "vitest";
import { findDaysInBetween, parseDatesAsPayload } from "./dates";

test("finds difference between 2026-05-01 and 2026-06-03", () => {
  expect(
    findDaysInBetween(new Date("2026-06-03"), new Date("2026-05-01")),
  ).toBe(33);
});

test("finds payload between 2026-05-01 and 2026-07-01", () => {
  expect(
    parseDatesAsPayload(new Date("2026-07-01"), new Date("2026-05-01")),
  ).toStrictEqual({
    closed: false,
    distance: 61,
    remaining: 28,
    delta: 0.54,
  });
});

test("finds payload between 2026-05-01 and 2026-06-01", () => {
  expect(
    parseDatesAsPayload(new Date("2026-06-01"), new Date("2026-05-01")),
  ).toStrictEqual({
    closed: true,
    distance: 31,
    remaining: 0,
    delta: 0,
  });
});

test("finds payload between 2026-06-03 and 2026-06-04", () => {
  expect(
    parseDatesAsPayload(new Date("2026-06-04"), new Date("2026-06-03")),
  ).toStrictEqual({
    closed: false,
    distance: 1,
    remaining: 1,
    delta: 0,
  });
});
