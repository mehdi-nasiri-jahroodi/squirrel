import config from "../../web/cloudflare.config";

// Only the deploy on GitHub may change production, after all checks have passed.
if (!process.env.GITHUB_ACTIONS) {
  throw new Error("Production is migrated by the deploy. Use bun run db:reset for local work.");
}

const webDirectory = `${import.meta.dir}/../../web`;
const databaseId = config.worker.env.DB.id;
if (!databaseId) throw new Error("The DB binding in cloudflare.config.ts has no ID");

const cf = Bun.spawn(
  [
    `${webDirectory}/node_modules/.bin/cf`,
    ...["d1", "migrations", "apply", databaseId],
    ...["--dir", `${import.meta.dir}/../migrations`],
  ],
  { cwd: webDirectory, stdout: "inherit", stderr: "inherit" },
);
process.exit(await cf.exited);
