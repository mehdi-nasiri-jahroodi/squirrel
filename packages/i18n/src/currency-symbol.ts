import { CURRENCY_DECIMALS, type Currency } from "@squirrel/schemas";

// "€", the same sign that formatMoney writes.
export const currencySymbol = (currency: Currency, locale: string) =>
  new Intl.NumberFormat(locale, { style: "currency", currency })
    .formatToParts(0)
    .find(({ type }) => type === "currency")?.value ?? currency;

// What an empty amount field shows: "0.00", or "0" for a currency without decimals.
export const emptyAmount = (currency: Currency, locale: string) =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: CURRENCY_DECIMALS[currency] }).format(0);
