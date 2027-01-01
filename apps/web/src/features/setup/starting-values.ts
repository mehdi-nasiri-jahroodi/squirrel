import { newHouseholdSchema } from "@squirrel/schemas";
import type { SetupValues } from "./form-schemas";
import { suggestCurrency } from "./suggest-currency";

const { displayName: memberNameSchema, timeZone: timeZoneSchema } = newHouseholdSchema.shape;

// The device can have a setting that is no place, such as "Etc/Unknown".
export function readDeviceTimeZone() {
  const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();
  return timeZoneSchema.safeParse(timeZone).success ? timeZone : "UTC";
}

// At home, people use the first name. An empty one is asked for when saving.
function suggestDisplayName(fullName: string) {
  const firstName = fullName.trim().split(/\s+/).at(0);
  return memberNameSchema.safeParse(firstName).data ?? "";
}

export const buildStartingValues = (
  homeName: string,
  fullName: string,
  timeZone: string,
): SetupValues => ({
  name: homeName,
  displayCurrency: suggestCurrency(timeZone),
  timeZone,
  displayName: suggestDisplayName(fullName),
  otherMembers: [],
});
