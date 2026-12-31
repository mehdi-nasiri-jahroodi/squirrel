import { Section } from "./section";

const BACKGROUNDS = [
  { name: "page", className: "bg-page text-text border border-surface" },
  { name: "surface", className: "bg-surface text-text" },
  { name: "surface-high", className: "bg-surface-high text-text" },
  { name: "track", className: "bg-track text-text" },
  { name: "brand", className: "bg-brand text-on-brand" },
  { name: "brand-tint", className: "bg-brand-tint text-on-brand-tint" },
];

const TEXTS = [
  { name: "text", className: "text-text", use: "Main text" },
  { name: "text-muted", className: "text-text-muted", use: "Secondary text" },
  { name: "brand-text", className: "text-brand-text", use: "Links, bars on track" },
  { name: "savings", className: "text-savings", use: "Savings" },
  { name: "status-warning", className: "text-status-warning", use: "Spending too fast" },
  { name: "status-over", className: "text-status-over", use: "Used up" },
];

export function ColorSection() {
  return (
    <Section title="Colors" note="Red text is used only on page and surface.">
      <ul className="grid grid-cols-2 gap-3 tablet:grid-cols-3">
        {BACKGROUNDS.map(({ name, className }) => (
          <li key={name} className={`rounded-lg p-4 pb-8 font-medium ${className}`}>
            {name}
          </li>
        ))}
      </ul>
      <ul className="grid gap-3 tablet:grid-cols-2">
        {["bg-page border border-surface", "bg-surface"].map((background) => (
          <li key={background} className={`grid gap-2 rounded-lg p-4 ${background}`}>
            {TEXTS.map(({ name, className, use }) => (
              <span key={name} className={`font-medium ${className}`}>
                {name}: {use}
              </span>
            ))}
          </li>
        ))}
      </ul>
      <div className="grid gap-2 rounded-2xl bg-brand p-6 font-medium text-on-brand">
        <span>on-brand: text on the month panel</span>
        <span className="text-savings-on-brand">savings-on-brand: Savings</span>
        <span className="text-warning-on-brand">warning-on-brand: Savings used</span>
      </div>
    </Section>
  );
}
