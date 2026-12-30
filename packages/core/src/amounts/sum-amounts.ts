import type { Currency, Money } from "@squirrel/schemas";

// Every calculation takes its amounts through here, so two currencies are never mixed.
export function amountIn(currency: Currency, money: Money) {
  if (money.currency !== currency) {
    throw new Error(`Cannot count ${money.currency} as ${currency}`);
  }
  return money.amountMinor;
}

export function sumAmounts(currency: Currency, amounts: Money[]) {
  return amounts.reduce((total, money) => total + amountIn(currency, money), 0);
}
