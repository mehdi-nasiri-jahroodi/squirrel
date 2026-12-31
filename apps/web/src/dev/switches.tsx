import { SegmentedControl } from "@squirrel/ui";
import { useState } from "react";

const THEMES = [
  { value: "system", label: "System", icon: "contrast" },
  { value: "light", label: "Light", icon: "light_mode" },
  { value: "dark", label: "Dark", icon: "dark_mode" },
] as const;
const DIRECTIONS = [
  { value: "ltr", label: "Left to right" },
  { value: "rtl", label: "Right to left" },
] as const;

type Theme = (typeof THEMES)[number]["value"];
export type Direction = (typeof DIRECTIONS)[number]["value"];

type SwitchesProps = { direction: Direction; onDirectionChange: (direction: Direction) => void };

export function Switches({ direction, onDirectionChange }: SwitchesProps) {
  const [theme, setTheme] = useState<Theme>("system");

  function changeTheme(chosen: Theme) {
    setTheme(chosen);
    if (chosen === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = chosen;
  }

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <SegmentedControl label="Theme" value={theme} onChange={changeTheme} options={THEMES} />
      <SegmentedControl
        label="Direction"
        value={direction}
        onChange={onDirectionChange}
        options={DIRECTIONS}
      />
    </div>
  );
}
