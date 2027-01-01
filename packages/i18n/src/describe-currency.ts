import type { Currency } from "@squirrel/schemas";

// Name and code, such as "Euro, EUR", because several currencies are called dollar.
export function describeCurrency(currency: Currency, locale: string) {
  const name = new Intl.DisplayNames(locale, { type: "currency" }).of(currency);
  return `${name}, ${currency}`;
}
