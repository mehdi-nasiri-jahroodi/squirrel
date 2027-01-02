import { newHouseholdSchema } from "@squirrel/schemas";

// The device can have a setting that is no place, such as "Etc/Unknown".
export function readDeviceTimeZone() {
  const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();
  return newHouseholdSchema.shape.timeZone.safeParse(timeZone).success ? timeZone : "UTC";
}
