import { z } from "zod";
import { memberToAddSchema } from "./household";

const { id: newIdSchema, displayName: memberNameSchema } = memberToAddSchema.shape;

// Someone in the list, or with a name someone new, who is added in the same step.
export const newInviteSchema = z
  .object({ memberId: z.string().max(64), displayName: memberNameSchema.optional() })
  .refine(
    ({ memberId, displayName }) =>
      displayName === undefined || newIdSchema.safeParse(memberId).success,
    { path: ["memberId"] },
  );
export type NewInvite = z.infer<typeof newInviteSchema>;

// Any text. A link that was cut off or invented is answered like one that has ended.
export const inviteSecretSchema = z.object({ secret: z.string().max(1000) });
