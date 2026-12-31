import {
  FILLED_ICONS,
  type FilledIconName,
  type IconName,
  ICONS,
  MIRRORED_ICONS,
} from "./icon-list";

const SIZE_CLASSES = { 20: "size-5", 24: "size-6", 32: "size-8", 48: "size-12" };

export type IconProps = {
  size?: keyof typeof SIZE_CLASSES;
  // For screen readers. Leave it out when words beside the icon say the same.
  label?: string;
} & (
  | { name: IconName; isFilled?: false }
  // Only some icons have a filled drawing.
  | { name: FilledIconName; isFilled: boolean }
);

export function Icon({ name, size = 24, isFilled, label }: IconProps) {
  const Drawing = isFilled ? FILLED_ICONS[name] : ICONS[name];
  const mirrored = MIRRORED_ICONS.has(name) ? "rtl:-scale-x-100" : "";
  const description = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };

  return (
    <Drawing
      className={`shrink-0 fill-current ${SIZE_CLASSES[size]} ${mirrored}`}
      {...description}
    />
  );
}
