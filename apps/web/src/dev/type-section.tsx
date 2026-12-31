import { Section } from "./section";

const SIZES = [
  { pixels: 72, className: "text-6xl font-bold font-stretch-112%", use: "€1,570" },
  { pixels: 44, className: "text-5xl font-bold font-stretch-112%", use: "€1,570" },
  { pixels: 36, className: "text-4xl font-bold font-stretch-112%", use: "January 2027" },
  { pixels: 30, className: "text-3xl font-bold font-stretch-112%", use: "January 2027" },
  { pixels: 24, className: "text-2xl font-bold", use: "Add expense" },
  { pixels: 20, className: "text-xl font-bold", use: "Budgets" },
  { pixels: 18, className: "text-lg font-bold", use: "Latest expenses" },
  { pixels: 16, className: "text-base", use: "Normal text, such as a row in a list" },
  { pixels: 14, className: "text-sm", use: "Help text below a field" },
  { pixels: 12, className: "text-xs", use: "Labels in the navigation" },
  { pixels: 10, className: "text-2xs", use: "Short extra labels only" },
];

export function TypeSection() {
  return (
    <Section title="Type" note="Roboto Flex. Titles and large numbers are a little wider.">
      <ul className="grid gap-4">
        {SIZES.map(({ pixels, className, use }) => (
          <li key={pixels} className="flex flex-wrap items-baseline gap-4">
            <span className="w-16 text-sm text-text-muted">{pixels} px</span>
            <span className={className}>{use}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
