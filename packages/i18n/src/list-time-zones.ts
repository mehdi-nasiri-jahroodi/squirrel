function describeTimeZone(timeZone: string, locale: string) {
  // UTC is no place, and browsers do not agree on a name for it.
  if (timeZone === "UTC") return timeZone;

  const city = timeZone.split("/").at(-1)?.replaceAll("_", " ") ?? timeZone;
  const name = new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: "longGeneric" })
    .formatToParts()
    .find(({ type }) => type === "timeZoneName")?.value;
  return `${city}, ${name}`;
}

// Some browsers also list old names such as "CET", which our API refuses, and offsets such as
// "Etc/GMT+1", which ignore summer time.
const isPlace = (timeZone: string) => timeZone.includes("/") && !timeZone.startsWith("Etc/");

// All time zones of the browser as "Berlin, Central European Time", sorted by city. Browsers and
// devices use older and newer names for some places. If both give the same text, the name of the
// device stays, so the list holds its time zone and shows no place twice.
export function listTimeZones(locale: string, deviceTimeZone: string) {
  const names = [...Intl.supportedValuesOf("timeZone").filter(isPlace), "UTC", deviceTimeZone];
  const nameByLabel = new Map(names.map((name) => [describeTimeZone(name, locale), name]));
  const { compare } = new Intl.Collator(locale);

  return [...nameByLabel]
    .map(([label, value]) => ({ value, label }))
    .sort((first, second) => compare(first.label, second.label));
}
