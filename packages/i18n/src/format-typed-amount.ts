import { CURRENCY_DECIMALS, type Money } from "@squirrel/schemas";

// A saved amount as a person would type it, to fill an amount field: 125000 becomes "1250.00". No
// currency, no minus and no separator for thousands, because the field takes none of them.
export function formatTypedAmount({ amountMinor, currency }: Money, locale: string) {
  const decimals = CURRENCY_DECIMALS[currency];
  // Safe assertion: two whole numbers around E- always form a number.
  const amount = `${Math.abs(amountMinor)}E-${decimals}` as `${number}`;

  return new Intl.NumberFormat(locale, {
    useGrouping: false,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    // The field reads only these digits, in every language.
    numberingSystem: "latn",
  }).format(amount);
}
