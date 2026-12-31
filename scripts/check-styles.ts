import { Glob } from "bun";

const root = `${import.meta.dir}/..`;

// The rules are in docs/phases/phase-02.md, "Right to left" and "Tokens".
const RULES = [
  {
    pattern:
      /(?<![\w-])-?(?:(?:scroll-)?[mp][lr]|left|right|border-[lr]|rounded-(?:[lr]|[tb][lr]))-(?:\[|\(|\d|px\b|auto\b|full\b|none\b|sm\b|md\b|lg\b|xl\b)/,
    advice: "Use a start or end class, such as ms-*, pe-*, inset-s-* or rounded-e-*.",
  },
  {
    pattern:
      /(?<![\w-])(?:text-(?:left|right)|(?:float|clear)-(?:left|right)|border-[lr](?:-[\w-]+)?)(?![\w-])/,
    advice: "Use a start or end class, such as text-start or border-e.",
  },
  {
    pattern: /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b|\b(?:rgba?|hsla?|oklch)\(/i,
    advice: "Use a color token. Color codes belong in packages/tokens/theme.css.",
  },
];

const FOLDERS = ["apps/web/src", "packages/ui/src"];
const paths = FOLDERS.flatMap((folder) =>
  [...new Glob("**/*.{ts,tsx,css}").scanSync(`${root}/${folder}`)].map(
    (path) => `${folder}/${path}`,
  ),
);

const problems: string[] = [];
for (const path of paths) {
  const lines = (await Bun.file(`${root}/${path}`).text()).split("\n");
  for (const [index, line] of lines.entries()) {
    for (const { pattern, advice } of RULES) {
      const found = pattern.exec(line)?.[0];
      if (found) problems.push(`${path}:${index + 1}: "${found}". ${advice}`);
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`✓ No left or right classes and no color codes in ${paths.length} files`);
