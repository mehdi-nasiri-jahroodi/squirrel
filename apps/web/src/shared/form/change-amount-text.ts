import { CURRENCY_DECIMALS, type Currency } from "@squirrel/schemas";

const NOT_IN_AMOUNTS = /[^\d.,]/g;
// The hyphen of a keyboard, and the signs that banks and text programs write in its place.
const MINUS = String.raw`\-‐‑‒–—−﹣－`;
const HAS_MINUS = new RegExp(`[${MINUS}]`, "u");
// Before or after what stands there. Behind a separator it stands for the decimals, as in "25,-".
const MINUS_AROUND = new RegExp(`^[${MINUS}]|[^.,][${MINUS}]$`, "u");
const NO_DECIMALS = new RegExp(`(?<=\\d)[.,][${MINUS}]+(?!\\d)`, "gu");
// How some bank statements write a minus.
const IN_BRACKETS = /^\s*\((.*)\)\s*$/;
// Pasted thousands, such as 1 250 or 1'250. Without the gap it is the same amount.
const GAP_OF_THOUSANDS = /(?<=\d)[\s'’](?=\d{3}(?!\d))/g;
// What may stand before or after one amount: a minus and a currency, such as €, EUR or "Fr.". The
// dot belongs to the currency, or "Fr. 50" would become .50. Short words for large numbers are none.
const AROUND = String.raw`[\s\p{Sc}${MINUS}]*(?:(?!mio|mrd|mln|tsd|bn)\p{L}{2,3}\.?)?[\s\p{Sc}${MINUS}]*`;
const ONE_AMOUNT = new RegExp(`^${AROUND}([\\d.,]*)${AROUND}$`, "iu");
const DECIMALS = /^\d*[.,](\d*)$/;

// True if the text only lost a piece, in any place.
function isShortened(before: string, text: string) {
  let same = 0;
  while (same < text.length && text[same] === before[same]) same += 1;
  return text.length < before.length && before.endsWith(text.slice(same));
}

function hasTooManyDecimals(before: string, text: string, currency: Currency) {
  const decimals = DECIMALS.exec(text)?.[1] ?? "";
  return decimals.length > CURRENCY_DECIMALS[currency] && !isShortened(before, text);
}

// Why something typed or pasted does not appear. Each has its hint.
export type AmountRefusal = "thousands" | "minus";

// What stands in an amount field after typing or pasting. Something that could be read as another
// amount, such as 1,250 as 1.25, is refused as a whole and never shortened. So is a minus, because
// whether money comes back is a switch: only with that switch on does -25 mean the same as 25.
// Removing is always possible, and a second separator stays visible. Saving checks both.
export function changeAmountText(
  before: string,
  typed: string,
  currency: Currency,
  isRefund: boolean,
): { text: string; refusal?: AmountRefusal } {
  // One typed letter, space or minus never gets in, and needs no explanation. But a minus beside an
  // amount can also be -25 that was pasted over 25.
  const isOneSign = typed.length === before.length + 1;
  if (isOneSign && typed.replace(NOT_IN_AMOUNTS, "") === before) {
    const isNegative = before !== "" && MINUS_AROUND.test(typed);
    return isNegative && !isRefund ? { text: before, refusal: "minus" } : { text: before };
  }

  const plain = typed
    .replace(IN_BRACKETS, "-$1")
    .replace(NO_DECIMALS, "")
    .replace(GAP_OF_THOUSANDS, "");
  const text = ONE_AMOUNT.exec(plain)?.[1];
  if (text === undefined) return { text: before, refusal: "thousands" };
  if (HAS_MINUS.test(plain) && !isRefund) return { text: before, refusal: "minus" };
  if (hasTooManyDecimals(before, text, currency)) return { text: before, refusal: "thousands" };
  return { text };
}
