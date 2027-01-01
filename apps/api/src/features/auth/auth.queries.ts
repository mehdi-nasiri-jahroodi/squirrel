import { and, eq, lt, notExists } from "drizzle-orm";
import type { Db } from "../../db/client";
import { account, member, user } from "../../db/schema";

const ONE_MINUTE = 60 * 1000;

// Better Auth saves the person and the way to sign in one after the other. If the request is
// stopped between the two, nobody can use the address any more. Such a person has no way to sign
// in and no household. The minute protects a registration that is still running.
export async function deleteUnfinishedUsers(db: Db, email?: string) {
  const deleted = await db
    .delete(user)
    .where(
      and(
        email ? eq(user.email, email.toLowerCase()) : undefined,
        lt(user.createdAt, new Date(Date.now() - ONE_MINUTE)),
        notExists(db.select({ id: account.id }).from(account).where(eq(account.userId, user.id))),
        notExists(db.select({ id: member.id }).from(member).where(eq(member.userId, user.id))),
      ),
    )
    .returning({ id: user.id });
  return deleted.length;
}
