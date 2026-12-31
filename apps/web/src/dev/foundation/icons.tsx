import { Icon, ICON_NAMES } from "@squirrel/ui";

const SIZES = [20, 24, 32, 48] as const;
const NAVIGATION = ["home", "receipt_long", "donut_small", "more_horiz"] as const;

export function Icons() {
  return (
    <div className="grid gap-6">
      <ul className="flex flex-wrap items-center gap-6">
        {SIZES.map((size) => (
          <li key={size} className="grid justify-items-center gap-2 text-sm text-text-muted">
            <Icon name="search" size={size} />
            {size} px
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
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
    </div>
  );
}
