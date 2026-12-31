import { expect, test } from "bun:test";

const css = await Bun.file(`${import.meta.dir}/theme.css`).text();

function readColor(name: string, theme: "light" | "dark") {
  const value = new RegExp(`--color-${name}: (.+);`).exec(css)?.[1] ?? "";
  const codes = value.match(/#[0-9a-f]{6}/g) ?? [];
  const code = theme === "dark" ? codes.at(-1) : codes.at(0);
  if (!code) throw new Error(`theme.css has no color ${name}`);
  return code;
}

// Both formulas are from WCAG 2.2, "relative luminance" and "contrast ratio".
function measureLuminance(code: string) {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(code.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function measureContrast(one: string, other: string) {
  const [lighter = 0, darker = 0] = [measureLuminance(one), measureLuminance(other)].toSorted(
    (first, second) => second - first,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

const NEUTRAL = ["page", "surface", "surface-high"];
const EVERYWHERE = [...NEUTRAL, "brand-tint"];
const ALLOWED = [
  { text: "text", backgrounds: EVERYWHERE },
  // Too weak on brand-tint in light. Use on-brand-tint there.
  { text: "text-muted", backgrounds: NEUTRAL },
  { text: "brand-text", backgrounds: EVERYWHERE },
  { text: "status-warning", backgrounds: NEUTRAL },
  { text: "savings", backgrounds: EVERYWHERE },
  // Too weak on surface-high too.
  { text: "status-over", backgrounds: ["page", "surface"] },
  { text: "on-brand-tint", backgrounds: ["brand-tint"] },
  { text: "on-brand", backgrounds: ["brand"] },
  { text: "savings-on-brand", backgrounds: ["brand"] },
  { text: "warning-on-brand", backgrounds: ["brand"] },
];

test.each(
  ALLOWED.flatMap(({ text, backgrounds }) =>
    backgrounds.map((background) => ({ text, background })),
  ),
)("$text is readable on $background", ({ text, background }) => {
  for (const theme of ["light", "dark"] as const) {
    const contrast = measureContrast(readColor(text, theme), readColor(background, theme));
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  }
});
