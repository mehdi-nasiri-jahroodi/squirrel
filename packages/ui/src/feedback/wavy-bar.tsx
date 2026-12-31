import { WavyLine } from "./wavy-line";

// For a colored card. "accent" and "warning" are the two colors that can be read there.
const COLOR_CLASSES = {
  strong: "text-on-brand",
  faint: "text-on-brand/30",
  accent: "text-savings-on-brand",
  warning: "text-warning-on-brand",
};

export type WavyBarPart = { value: number; color: keyof typeof COLOR_CLASSES };

export type WavyBarProps = {
  // What the bar shows, in words, for screen readers.
  label: string;
  // The first part is wavy, the others are straight. A part of zero or less is left out.
  parts: readonly [WavyBarPart, ...WavyBarPart[]];
};

export function WavyBar({ label, parts: [first, ...others] }: WavyBarProps) {
  const straight = others.filter(({ value }) => value > 0);
  const total = [first, ...straight].reduce((sum, { value }) => sum + (value > 0 ? value : 0), 0);
  // The browser shares out the width, and keeps every part at least 6 px wide.
  const share = (value: number) => ({ flexGrow: (value / total) * 100 });

  return (
    <div role="img" aria-label={label} className="flex h-2.75 items-center gap-px">
      {total <= 0 && <div className="h-1.75 flex-1 rounded-full bg-on-brand/30" />}
      {first.value > 0 && (
        <div
          className={`min-w-1.5 basis-0 ${COLOR_CLASSES[first.color]}`}
          style={share(first.value)}
        >
          <WavyLine hasFlatEnd={straight.length > 0} />
        </div>
      )}
      {straight.map(({ value, color }, index) => (
        <div
          key={index}
          className={`h-1.75 min-w-1.5 basis-0 bg-current first:rounded-s-full last:rounded-e-full ${COLOR_CLASSES[color]}`}
          style={share(value)}
        />
      ))}
    </div>
  );
}
