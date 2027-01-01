import { integer } from "drizzle-orm/sqlite-core";

export const time = (name: string) => integer(name, { mode: "timestamp_ms" });

const now = () => new Date();

export const recordedTimes = {
  createdAt: time("created_at").notNull().$defaultFn(now),
  updatedAt: time("updated_at").notNull().$defaultFn(now).$onUpdateFn(now),
};

// For every table people can edit. A change names the version it started from, so two people
// cannot overwrite each other.
export const version = integer("version").notNull().default(1);

export const newId = () => crypto.randomUUID();
