import { Switch as RadixSwitch } from "radix-ui";
import { Icon } from "../icons/icon";
import type { IconName } from "../icons/icon-list";

export type SwitchProps = {
  label: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  icon?: IconName;
  isDisabled?: boolean;
};

// The whole row is the label, so a tap anywhere on it changes the switch.
export function Switch({ label, isOn, onChange, icon, isDisabled = false }: SwitchProps) {
  return (
    <label
      className={`flex min-h-14 items-center gap-3 joined-corners bg-surface px-4 ${isDisabled ? "cursor-not-allowed text-text-muted" : "cursor-pointer text-text in-disabled:cursor-not-allowed in-disabled:text-text-muted"}`}
    >
      {icon && <Icon name={icon} />}
      {label}
      <RadixSwitch.Root
        checked={isOn}
        onCheckedChange={onChange}
        disabled={isDisabled}
        className="group focus-ring ms-auto flex h-8 w-13 shrink-0 items-center rounded-full border-2 border-text-muted px-1.5 transition-colors data-[state=checked]:border-brand data-[state=checked]:bg-brand"
      >
        <RadixSwitch.Thumb className="size-4 rounded-full bg-text-muted transition data-[state=checked]:translate-x-5 data-[state=checked]:scale-125 data-[state=checked]:bg-on-brand rtl:data-[state=checked]:-translate-x-5" />
      </RadixSwitch.Root>
    </label>
  );
}
