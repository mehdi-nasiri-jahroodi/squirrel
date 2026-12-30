import { CURRENCY_DECIMALS, type Money } from "@squirrel/schemas";

type FormatMoneyOptions = {
  // For large single numbers: €3,000 instead of €3,000.00. Lists keep the zeros, so amounts line up.
  hideZeroDecimals?: boolean;
};

export function formatMoney(
  { amountMinor, currency }: Money,
  locale: string,
  { hideZeroDecimals = false }: FormatMoneyOptions = {},
) {
  const decimals = CURRENCY_DECIMALS[currency];
  // As text, 1250E-2 is exactly 12.50. A division would be floating-point math.
  // Safe assertion: two whole numbers around E- always form a number.
  const amount = `${amountMinor}E-${decimals}` as `${number}`;

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    trailingZeroDisplay: hideZeroDecimals ? "stripIfInteger" : "auto",
  }).format(amount);
}
