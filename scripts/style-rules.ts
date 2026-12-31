// The rules are in docs/phases/phase-02.md, "Right to left" and "Tokens".

const HEX = String.raw`#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])`;
const COLOR_WORDS =
  "white|black|gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const COLOR_CLASSES =
  "bg|text|border(?:-[xytbse])?|fill|stroke|ring|outline|from|via|to|shadow|accent|caret|divide|decoration|placeholder";

const START_AND_END = "Use start and end, such as ms-*, pe-*, text-start or marginInlineStart.";
const COLOR_TOKEN = "Use a color token, such as bg-brand. Colors belong in packages/tokens.";
const LISTED_SIZE = "Use a size, corner or weight from packages/tokens/theme.css.";

const RULES = [
  // Classes such as pl-4 and -left-2. A dot before it means code, such as rect.left-1.
  {
    pattern:
      /(?<![\w.-])-?(?:(?:scroll-)?[mp][lr]|left|right|rounded-(?:[lr]|[tb][lr]))-(?:[[(\d]|(?:px|auto|full|none|sm|md|lg|xl)(?![\w-]))/,
    advice: START_AND_END,
  },
  {
    pattern:
      /(?<![\w.-])(?:(?:text|float|clear)-(?:left|right)|rounded-(?:[lr]|[tb][lr])|border-[lr](?:-[\w[(-]+)?)(?![\w-])/,
    advice: START_AND_END,
  },
  // CSS properties, also in style={{ }}. "left" alone is a word of the product, so not everywhere.
  {
    pattern:
      /(?:margin|padding|border)-(?:left|right)|border-(?:top|bottom)-(?:left|right)-radius|(?:margin|padding|border)(?:Left|Right)|border(?:Top|Bottom)(?:Left|Right)Radius/,
    advice: START_AND_END,
  },
  {
    pattern:
      /(?:text-align|textAlign|float|clear):\s*["']?(?:left|right)\b|^\s*(?:left|right):[^,]*;|style=\{\{[^}]*(?<!\w)(?:left|right):/,
    advice: START_AND_END,
  },
  // A color code only where a color can stand: not in href="#add", url(#fade) or "see #100".
  {
    pattern: new RegExp(
      String.raw`(?:[[_,:]|(?<!url)\(|(?:solid|dashed|dotted|px|rem|%|\d|,|:)\s)\s*${HEX}|(?<!(?:href|to)=\{?)["'\x60]${HEX}["'\x60]`,
      "i",
    ),
    advice: COLOR_TOKEN,
  },
  { pattern: /(?<![a-z])(?:rgba?|hsla?|hwb|(?:ok)?(?:lab|lch))\(/i, advice: COLOR_TOKEN },
  {
    pattern: new RegExp(
      String.raw`(?<![\w.-])(?:${COLOR_CLASSES})-(?:\[[a-z]+\]|(?:${COLOR_WORDS})(?:-\d+)?(?![\w-]))`,
    ),
    advice: COLOR_TOKEN,
  },
  {
    pattern: new RegExp(
      String.raw`(?:color|background|fill|stroke)["']?\s*[:=]\s*\{?["']?(?:${COLOR_WORDS})(?![\w-])`,
      "i",
    ),
    advice: COLOR_TOKEN,
  },
  // Classes that Tailwind would make outside our list, or silently not make at all.
  {
    pattern:
      /(?<![\w.-])(?:text-(?:\[\d|[789]xl)|rounded(?:-[a-z]{1,2})?-(?:\[|(?:xs|[34]xl)(?![\w-]))|font-(?:thin|extralight|light|semibold|extrabold|black|\[\d)(?![\w-]))/,
    advice: LISTED_SIZE,
  },
  { pattern: /(?<![\w-])(?:max-)?(?:sm|xl|2xl):(?=[\w[-])/, advice: "Use only md and lg." },
];

export function findStyleProblems(source: string) {
  // Comments become spaces, so the line numbers stay correct. "://" is an address, not a comment.
  const code = source.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*/g, (comment) =>
    comment.replace(/[^\n]/g, " "),
  );

  return code.split("\n").flatMap((line, index) =>
    RULES.flatMap(({ pattern, advice }) => {
      const found = pattern.exec(line)?.[0];
      return found ? [{ line: index + 1, found: found.trim(), advice }] : [];
    }),
  );
}
