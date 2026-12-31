import { Glob } from "bun";
import { findStyleProblems } from "./style-rules";

const root = `${import.meta.dir}/..`;
const FOLDERS = ["apps/web/src", "packages/ui/src"];

const paths = FOLDERS.flatMap((folder) =>
  [...new Glob("**/*.{ts,tsx,css}").scanSync(`${root}/${folder}`)].map(
    (path) => `${folder}/${path}`,
  ),
);

const problems: string[] = [];
for (const path of paths) {
  for (const { line, found, advice } of findStyleProblems(
    await Bun.file(`${root}/${path}`).text(),
  )) {
    problems.push(`${path}:${line}: "${found}". ${advice}`);
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`✓ Only start and end, color tokens and listed sizes in ${paths.length} files`);
