import { rm } from "node:fs/promises";
import config from "../../web/cloudflare.config";
import { createDb } from "../src/db/client";
import { buildSampleData } from "../src/db/seed";

const webDirectory = `${import.meta.dir}/../../web`;
const migrationsDirectory = `${import.meta.dir}/../migrations`;
const databaseId = config.worker.env.DB.id;
if (!databaseId) throw new Error("The DB binding in cloudflare.config.ts has no ID");

// Every database command goes through here, so none can miss --local and reach production.
async function runOnLocalDatabase(id: string, command: string[], options: string[]) {
  const cf = Bun.spawn(
    [`${webDirectory}/node_modules/.bin/cf`, "d1", ...command, id, "--local", ...options],
    { cwd: webDirectory, stdout: "ignore", stderr: "inherit" },
  );
  if ((await cf.exited) !== 0) throw new Error(`cf d1 ${command.join(" ")} failed`);
}

await rm(`${webDirectory}/.cloudflare/state/v3/d1`, { recursive: true, force: true });
await runOnLocalDatabase(databaseId, ["migrations", "apply"], ["--dir", migrationsDirectory]);

// Safe assertion: the statements are only turned into SQL here; cf runs them.
const thisMonth = new Date().toISOString().slice(0, 7);
const sampleData = buildSampleData(createDb({} as D1Database), thisMonth);
const statements = sampleData.map((insert) => {
  const { sql, params } = insert.toSQL();
  if (params.includes(null)) throw new Error("cf cannot send an empty value. Leave the field out.");
  // cf accepts only text here. SQLite turns it back into a number in a number column.
  return { sql, params: params.map(String) };
});
await runOnLocalDatabase(databaseId, ["raw"], ["--batch", JSON.stringify(statements)]);

console.log(
  "The local database is reset and holds the sample data. Restart bun run dev if it is running.",
);
