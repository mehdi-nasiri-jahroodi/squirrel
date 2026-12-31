import { expect, test } from "bun:test";
import { compile } from "tailwindcss";

const defaults = await Bun.file(
  Bun.fileURLToPath(import.meta.resolve("tailwindcss/theme.css")),
).text();
const ours = await Bun.file(`${import.meta.dir}/theme.css`).text();

// The font import is left out: it has no classes, and compile() reads no files.
async function buildCss(classes: string[]) {
  const theme = ours.replace(/^@import .*$/m, "");
  return (await compile(`${defaults}\n${theme}\n@tailwind utilities;`)).build(classes);
}

test.each(["bg-red-500", "bg-white", "text-7xl", "font-semibold", "rounded-3xl"])(
  "Tailwind's own %s creates no style",
  async (name) => {
    expect(await buildCss([name, "bg-brand"])).not.toContain(`.${name}`);
  },
);

test("text sizes and corners are the ones in the plan", async () => {
  const css = await buildCss([
    ...["2xs", "xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl"].map(
      (size) => `text-${size}`,
    ),
    ...["sm", "md", "lg", "pill", "xl", "2xl"].map((corner) => `rounded-${corner}`),
  ]);
  const readValues = (pattern: RegExp) =>
    [...css.matchAll(pattern)].map((match) => Number(match[1])).toSorted((one, two) => one - two);

  expect(readValues(/--text-\w+: ([\d.]+)rem/g).map((rem) => rem * 16)).toEqual([
    10, 12, 14, 16, 18, 20, 24, 30, 36, 44, 72,
  ]);
  expect(readValues(/--radius-\w+: (\d+)px/g)).toEqual([6, 14, 20, 24, 28, 36]);
});
