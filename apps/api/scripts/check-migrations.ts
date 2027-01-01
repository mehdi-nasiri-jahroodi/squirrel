import { cp, rm } from "node:fs/promises";
import { $ } from "bun";

// Relative, because drizzle-kit cannot write to an absolute path.
const COPY = "./node_modules/.migrations-check";

process.chdir(`${import.meta.dir}/..`);

async function findEditedMigrations() {
  // Added files are fine. Anything else changes a migration that may have run in production.
  const edited =
    await $`git diff --merge-base origin/main --diff-filter=a --name-only -- ${"migrations/*.sql"}`.text();
  return edited.trim();
}

// To change a column, drizzle-kit copies the table and drops the old one with foreign keys off. D1
// keeps them on, so dropping household would silently delete all members and categories.
async function findTableRebuilds() {
  const files = await Array.fromAsync(new Bun.Glob("migrations/*.sql").scan());
  const rebuilds: string[] = [];
  for (const file of files) {
    if (/PRAGMA\s+foreign_keys\s*=\s*OFF/i.test(await Bun.file(file).text())) rebuilds.push(file);
  }
  return rebuilds.join("\n");
}

async function generateIntoCopy() {
  // On a copy, so the check never writes a migration into the project.
  await rm(COPY, { recursive: true, force: true });
  await cp("./migrations", COPY, { recursive: true });
  const output =
    await $`node_modules/.bin/drizzle-kit generate --dialect sqlite --schema ./src/db/schema --out ${COPY} 2>&1`.text();
  await rm(COPY, { recursive: true });
  return output;
}

const editedMigrations = await findEditedMigrations();
if (editedMigrations) {
  console.error(`Existing migrations must not change. Add a new one instead:\n${editedMigrations}`);
  process.exit(1);
}

const tableRebuilds = await findTableRebuilds();
if (tableRebuilds) {
  console.error(
    `These migrations rebuild a table, which can delete rows of other tables on D1. See docs/agent-notes.md:\n${tableRebuilds}`,
  );
  process.exit(1);
}

// drizzle-kit exits with 0 even after an error, so only its clear answer counts.
const output = await generateIntoCopy();
if (!output.includes("No schema changes")) {
  console.error(`The schema and the migrations differ. Run bun run db:generate.\n${output}`);
  process.exit(1);
}

console.log("✓ Migrations match the schema, no existing one changed, and none rebuilds a table");
