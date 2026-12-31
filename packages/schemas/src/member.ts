import { z } from "zod";

export const memberTypeSchema = z.enum(["adult", "child", "pet"]);
export type MemberType = z.infer<typeof memberTypeSchema>;

// Only members with a login have a role.
export const memberRoleSchema = z.enum(["owner", "editor"]);
export type MemberRole = z.infer<typeof memberRoleSchema>;
