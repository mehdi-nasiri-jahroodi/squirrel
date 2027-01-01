import { expect, spyOn, test } from "bun:test";
import { listTimeZones } from "./list-time-zones";

const findLabel = (timeZone: string) =>
  listTimeZones("en", "Europe/Berlin").find(({ value }) => value === timeZone)?.label;

test.each([
  { timeZone: "Europe/Berlin", label: "Berlin, Central European Time" },
  { timeZone: "America/New_York", label: "New York, Eastern Time" },
  { timeZone: "UTC", label: "UTC" },
])("$timeZone is shown as $label", ({ timeZone, label }) => {
  expect(findLabel(timeZone)).toBe(label);
});

test.each([
  "Asia/Calcutta",
  "Asia/Kolkata",
  "America/Buenos_Aires",
  "America/Argentina/Buenos_Aires",
])("with %s on the device, it is in the list and no text is there twice", (timeZone) => {
  const list = listTimeZones("en", timeZone);

  expect(list.map(({ value }) => value)).toContain(timeZone);
  expect(new Set(list.map(({ label }) => label)).size).toBe(list.length);
});

test("the list is sorted by city", () => {
  const labels = listTimeZones("en", "Europe/Berlin").map(({ label }) => label);

  expect(labels).toEqual(labels.toSorted(new Intl.Collator("en").compare));
});

test("old names and offsets that a browser lists are left out", () => {
  const supported = spyOn(Intl, "supportedValuesOf");
  supported.mockReturnValue(["CET", "Etc/GMT+1", "Europe/Berlin"]);
  const values = listTimeZones("en", "Europe/Berlin").map(({ value }) => value);
  supported.mockRestore();

  expect(values).toEqual(["Europe/Berlin", "UTC"]);
});
