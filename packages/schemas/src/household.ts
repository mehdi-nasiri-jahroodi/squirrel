import { z } from "zod";
import { memberTypeSchema } from "./member";
import { currencySchema } from "./money";
import { nameSchema } from "./name";

// Registration is open to everyone, and each home writes at least 16 rows.
export const MAX_OWNED_HOUSEHOLDS = 10;
export const MAX_MEMBERS = 20;
export const MAX_HOME_NAME_LENGTH = 40;
export const MAX_MEMBER_NAME_LENGTH = 30;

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

const memberNameSchema = nameSchema(MAX_MEMBER_NAME_LENGTH);

export const newMemberSchema = z.object({ displayName: memberNameSchema, type: memberTypeSchema });
export type NewMember = z.infer<typeof newMemberSchema>;

// Someone added later. The app makes the ID, so a second try after a lost answer adds nobody twice.
export const memberToAddSchema = newMemberSchema.extend({ id: z.uuid() });
export type MemberToAdd = z.infer<typeof memberToAddSchema>;

export const newHouseholdSchema = z.object({
  // Made by the app. Two taps, or a second try after a lost answer, then save one home.
  id: z.uuid(),
  name: nameSchema(MAX_HOME_NAME_LENGTH),
  displayCurrency: currencySchema,
  timeZone: z.string().max(64).refine(isTimeZone),
  // The name of the person who sets it up.
  displayName: memberNameSchema,
  // Everyone else. None of them has a login yet.
  otherMembers: z.array(newMemberSchema).max(MAX_MEMBERS - 1),
});
export type NewHousehold = z.infer<typeof newHouseholdSchema>;
