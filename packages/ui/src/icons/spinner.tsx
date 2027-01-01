import { Icon, type IconProps } from "./icon";

// Takes the place of an icon while something is being done. The control around it says aria-busy.
export function Spinner({ size = 24 }: Pick<IconProps, "size">) {
  return (
    <span className="animate-spin motion-reduce:animate-none">
      <Icon name="progress_activity" size={size} />
    </span>
  );
}
