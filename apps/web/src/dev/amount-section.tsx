import { formatMoney } from "@squirrel/i18n";
import { Section } from "./section";

const LOCALES = ["en", "de", "fa"];
const AMOUNTS_MINOR = [90000, 11150, -2000];

export function AmountSection() {
  return (
    <Section title="Amounts" note="Digits of equal width, in three languages.">
      <div className="grid gap-3 tablet:grid-cols-3">
        {LOCALES.map((locale) => (
          <ul key={locale} className="grid gap-1 rounded-lg bg-surface p-4 text-end tabular-nums">
            {AMOUNTS_MINOR.map((amountMinor) => (
              <li key={amountMinor}>
                <bdi>{formatMoney({ amountMinor, currency: "EUR" }, locale)}</bdi>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </Section>
  );
}
