import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { BACKUP_DIRECTORY, runWrangler } from "./backup-files";

type QueryResult = { results: Record<string, string | number>[] };

async function findNewestBackup() {
  const files = await Array.fromAsync(new Bun.Glob("backup-*.sql").scan(BACKUP_DIRECTORY));
  const newest = files.sort().at(-1);
  if (!newest) throw new Error(`No backup in ${BACKUP_DIRECTORY}. Run bun run db:backup first.`);
  return `${BACKUP_DIRECTORY}/${newest}`;
}

// Restores into a new, empty database, so neither production nor the local database is touched.
async function restoreAndCount(file: string, directory: string) {
  const configFile = `${directory}/wrangler.json`;
  const database = { binding: "DB", database_name: "restore-check", database_id: "restore-check" };
  await Bun.write(configFile, JSON.stringify({ name: "restore-check", d1_databases: [database] }));

  async function execute(options: string[]) {
    const output = await runWrangler([
      ...["d1", "execute", "DB", "--config", configFile],
      ...["--local", "--persist-to", `${directory}/state`, "--json", ...options],
    ]);
    // Safe assertion: this is the documented form of Wrangler's --json output.
    return JSON.parse(output) as QueryResult[];
  }

  await execute(["--file", file]);

  const [tables, brokenReferences] = await execute([
    "--command",
    "SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name; PRAGMA foreign_key_check;",
  ]);
  const names = tables?.results.map((table) => String(table.name)) ?? [];
  if (!names.includes("d1_migrations")) throw new Error("The backup holds no migrated database");
  if (brokenReferences?.results.length)
    throw new Error("The backup has rows that refer to nothing");

  const counts = await execute([
    "--command",
    names.map((name) => `SELECT '${name}' AS name, count(*) AS rows FROM "${name}"`).join(";"),
  ]);
  return counts.flatMap((count) => count.results);
}

const file = Bun.argv[2] ? resolve(Bun.argv[2]) : await findNewestBackup();
const directory = await mkdtemp(`${tmpdir()}/squirrel-restore-`);
try {
  const tables = await restoreAndCount(file, directory);
  console.log(`✓ ${file} can be restored`);
  for (const table of tables) console.log(`  ${table.name}: ${table.rows} rows`);
} finally {
  await rm(directory, { recursive: true });
}
