import type { IconName } from "../icons/icon-list";

export type Choice<Value extends string> = { value: Value; label: string; icon?: IconName };

// What every component for choosing one of several needs.
export type ChoiceProps<Value extends string, Option = Choice<Value>> = {
  label: string;
  value: Value;
  onChange: (value: Value) => void;
  options: readonly Option[];
};
