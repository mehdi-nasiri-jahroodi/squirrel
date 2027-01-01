import { expect, test } from "bun:test";
import { formatDay } from "./format-day";

test.each([
  ["en", "23 January"],
  ["de", "23. Januar"],
])("a day in %s is shown as %s", (locale, text) => {
  // Without "Z", so it is noon on the device that runs the test.
  expect(formatDay(new Date("2027-01-23T12:00:00"), locale)).toBe(text);
});
