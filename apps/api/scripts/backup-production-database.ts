import { chmod, mkdir, rename } from "node:fs/promises";
import { BACKUP_DIRECTORY, runWrangler } from "./backup-files";

// Wrangler finds the database by its name in Cloudflare.
const DATABASE_NAME = "squirrel";

const time = new Date().toISOString().slice(0, 19).replaceAll(":", "-");
const file = `${BACKUP_DIRECTORY}/backup-${time}.sql`;
const unfinishedFile = `${file}.unfinished`;

await mkdir(BACKUP_DIRECTORY, { recursive: true, mode: 0o700 });
await runWrangler([
  ...["d1", "export", DATABASE_NAME, "--remote"],
  ...["--skip-confirmation", "--output", unfinishedFile],
]);
await chmod(unfinishedFile, 0o600);
// Renamed only now, so an interrupted export never looks like a backup.
await rename(unfinishedFile, file);

console.log(`✓ Saved ${file}\nRun bun run db:backup:check to prove that it can be restored.`);
