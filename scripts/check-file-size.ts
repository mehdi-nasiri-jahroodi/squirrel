const root = `${import.meta.dir}/..`;
const approvedList = await Bun.file(`${root}/docs/large-files.md`).text();

// Only rows that name a file have a slash in the first column.
const approvedFiles = approvedList
  .split("\n")
  .map((line) => /^\|\s*`?([^|`\s]+\/[^|`\s]+)`?\s*\|/.exec(line)?.[1])
  .filter((path) => path !== undefined);

// A second run with its own config: bunfig.toml already uses max-lines for the warning at 300.
const lint = Bun.spawn(
  [
    process.execPath,
    "--config=scripts/file-size.toml",
    "lint",
    "--no-script",
    ...approvedFiles.map((path) => `--ignore-pattern=${path}`),
  ],
  { cwd: root, stdout: "inherit", stderr: "inherit" },
);

process.exit(await lint.exited);
