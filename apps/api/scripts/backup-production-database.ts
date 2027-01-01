import { chmod, mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { BACKUP_DIRECTORY, runWrangler } from "./backup-files";

// Wrangler finds the database by its name in Cloudflare.
const DATABASE_NAME = "squirrel";

async function exportPart(directory: string, leftOut: "--no-data" | "--no-schema") {
  const file = `${directory}/${leftOut}.sql`;
  await runWrangler([
    ...["d1", "export", DATABASE_NAME, "--remote"],
    ...["--skip-confirmation", leftOut, "--output", file],
  ]);
  return Bun.file(file).text();
}

const time = new Date().toISOString().slice(0, 19).replaceAll(":", "-");
const file = `${BACKUP_DIRECTORY}/backup-${time}.sql`;

await mkdir(BACKUP_DIRECTORY, { recursive: true, mode: 0o700 });
const unfinished = await mkdtemp(`${BACKUP_DIRECTORY}/unfinished-`);
try {
  // All tables before all rows. One export mixes them, and a row that refers to a table further
  // down, such as an account to its user, cannot be restored.
  const tables = await exportPart(unfinished, "--no-data");
  const rows = await exportPart(unfinished, "--no-schema");

  const unfinishedFile = `${unfinished}/backup.sql`;
  await Bun.write(unfinishedFile, `${tables}\n${rows}`);
  await chmod(unfinishedFile, 0o600);
  // Moved only now, so an interrupted export never looks like a backup.
  await rename(unfinishedFile, file);
} finally {
  await rm(unfinished, { recursive: true });
}

console.log(`✓ Saved ${file}\nRun bun run db:backup:check to prove that it can be restored.`);
