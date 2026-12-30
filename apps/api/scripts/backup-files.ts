import { homedir } from "node:os";

// Outside the repository, because the repository is public and a backup holds real data.
export const BACKUP_DIRECTORY = `${homedir()}/squirrel-backups`;

const wranglerPath = `${import.meta.dir}/../node_modules/.bin/wrangler`;

// Wrangler is used only for backups. Everything else goes through cf.
export async function runWrangler(command: string[]) {
  const wrangler = Bun.spawn([wranglerPath, ...command], {
    env: { ...process.env, WRANGLER_HIDE_BANNER: "true", WRANGLER_SEND_METRICS: "false" },
    stdout: "pipe",
    stderr: "inherit",
  });
  const output = await new Response(wrangler.stdout).text();
  if ((await wrangler.exited) !== 0) {
    throw new Error(`wrangler ${command.slice(0, 2).join(" ")} failed\n${output}`);
  }
  return output;
}
