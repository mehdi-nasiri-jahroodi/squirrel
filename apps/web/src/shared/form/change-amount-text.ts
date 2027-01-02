import { CURRENCY_DECIMALS, type Currency } from "@squirrel/schemas";

const NOT_IN_AMOUNTS = /[^\d.,]/g;
// Pasted thousands, such as 1 250 or 1'250. Without the gap it is the same amount.
const GAP_OF_THOUSANDS = /(?<=\d)[\s'’](?=\d{3}(?!\d))/g;
// What may stand before or after one amount: a minus and a currency, such as €, EUR or "Fr.". The
// dot belongs to the currency, or "Fr. 50" would become .50. Short words for large numbers are none.
const AROUND = String.raw`[\s\p{Sc}\-−–]*(?:(?!mio|mrd|mln|tsd|bn)\p{L}{2,3}\.?)?[\s\p{Sc}\-−–]*`;
const ONE_AMOUNT = new RegExp(`^${AROUND}([\\d.,]*)${AROUND}$`, "iu");
const DECIMALS = /^\d*[.,](\d*)$/;

// True if the text only lost a piece, in any place.
function isShortened(before: string, text: string) {
  let same = 0;
  while (same < text.length && text[same] === before[same]) same += 1;
  return text.length < before.length && before.endsWith(text.slice(same));
}

// What stands in an amount field after typing or pasting. Something that could be read as another
// amount, such as 1,250 as 1.25, is refused as a whole and never shortened. Removing is always
// possible, and a second separator stays visible. Saving checks both.
export function changeAmountText(before: string, typed: string, currency: Currency) {
  // One typed letter, space or minus never gets in, and needs no explanation.
  const isOneSign = typed.length === before.length + 1;
  if (isOneSign && typed.replace(NOT_IN_AMOUNTS, "") === before) {
    return { text: before, isRefused: false };
  }

  const text = ONE_AMOUNT.exec(typed.replace(GAP_OF_THOUSANDS, ""))?.[1];
  if (text === undefined) return { text: before, isRefused: true };

  const decimals = DECIMALS.exec(text)?.[1] ?? "";
  const isRefused = decimals.length > CURRENCY_DECIMALS[currency] && !isShortened(before, text);
  return { text: isRefused ? before : text, isRefused };
}
