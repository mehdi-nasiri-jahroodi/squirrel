import { z } from "zod";
import { memberTypeSchema } from "./member";
import { currencySchema } from "./money";
import { nameSchema } from "./name";

export const MAX_MEMBERS = 20;

// Asked and not looked up in a list, because browsers and servers use different names for some
// places. Only names of places and UTC: an offset such as +01:00 does not follow summer time, and
// not every browser knows short names such as PST.
function isTimeZone(name: string) {
  if (name !== "UTC" && !/^[A-Za-z]+\//.test(name)) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

const memberNameSchema = nameSchema(30);

export const newHouseholdSchema = z.object({
  name: nameSchema(40),
  displayCurrency: currencySchema,
  timeZone: z.string().max(64).refine(isTimeZone),
  // The name of the person who sets it up.
  displayName: memberNameSchema,
  // Everyone else. None of them has a login yet.
  otherMembers: z
    .array(z.object({ displayName: memberNameSchema, type: memberTypeSchema }))
    .max(MAX_MEMBERS - 1),
});
export type NewHousehold = z.infer<typeof newHouseholdSchema>;
