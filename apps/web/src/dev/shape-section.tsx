import { Section } from "./section";

const CORNERS = [
  { name: "6 px", className: "rounded-sm" },
  { name: "14 px", className: "rounded-md" },
  { name: "20 px", className: "rounded-lg" },
  { name: "28 px", className: "rounded-xl" },
  { name: "36 px", className: "rounded-2xl" },
  { name: "Full", className: "rounded-full" },
];

const SPACES = [
  { pixels: 2, className: "w-0.5" },
  { pixels: 3, className: "w-0.75" },
  { pixels: 4, className: "w-1" },
  { pixels: 6, className: "w-1.5" },
  { pixels: 8, className: "w-2" },
  { pixels: 10, className: "w-2.5" },
  { pixels: 12, className: "w-3" },
  { pixels: 16, className: "w-4" },
  { pixels: 20, className: "w-5" },
  { pixels: 24, className: "w-6" },
  { pixels: 32, className: "w-8" },
  { pixels: 48, className: "w-12" },
  { pixels: 64, className: "w-16" },
];

const HEIGHTS = [
  { name: "44 px", className: "h-11" },
  { name: "48 px", className: "h-12" },
  { name: "56 px", className: "h-14" },
  { name: "64 px", className: "h-16" },
];

export function ShapeSection() {
  return (
    <Section title="Corners, spacing and heights">
      <ul className="grid grid-cols-3 gap-3 tablet:grid-cols-6">
        {CORNERS.map(({ name, className }) => (
          <li
            key={name}
            className={`grid aspect-square place-items-center bg-brand-tint text-on-brand-tint ${className}`}
          >
            {name}
          </li>
        ))}
      </ul>
      <ul className="flex flex-wrap items-end gap-4">
        {SPACES.map(({ pixels, className }) => (
          <li key={pixels} className="grid justify-items-start gap-1 text-sm text-text-muted">
            <span className={`h-8 bg-brand ${className}`} />
            {pixels}
          </li>
        ))}
      </ul>
      <ul className="flex flex-wrap items-end gap-3">
        {HEIGHTS.map(({ name, className }) => (
          <li key={name} className={`flex items-center rounded-full bg-surface px-5 ${className}`}>
            {name}
          </li>
        ))}
      </ul>
    </Section>
  );
}
