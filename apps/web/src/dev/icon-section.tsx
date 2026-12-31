import { Icon, ICON_NAMES } from "@squirrel/ui";
import { Section } from "./section";

const SIZES = [20, 24, 32, 48] as const;
const NAVIGATION = ["home", "receipt_long", "donut_small", "more_horiz"] as const;

export function IconSection() {
  return (
    <Section title="Icons" note="Back and next turn around from right to left. The others do not.">
      <ul className="flex flex-wrap items-center gap-6">
        {SIZES.map((size) => (
          <li key={size} className="grid justify-items-center gap-2 text-sm text-text-muted">
            <Icon name="search" size={size} />
            {size} px
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-2 gap-3 tablet:grid-cols-5">
        {ICON_NAMES.map((name) => (
          <li key={name} className="flex items-center gap-2.5 rounded-lg bg-surface p-3 text-sm">
            <Icon name={name} />
            {name}
          </li>
        ))}
      </ul>
      <div className="flex gap-4 text-brand-text">
        {NAVIGATION.map((name) => (
          <Icon key={name} name={name} isFilled label={`${name}, filled`} />
        ))}
      </div>
    </Section>
  );
}
