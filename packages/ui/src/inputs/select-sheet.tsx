import { useState } from "react";
import { Icon } from "../icons/icon";
import { BottomSheet } from "../overlays/bottom-sheet";
import { PickerField } from "./picker-field";
import type { SelectProps } from "./select";

// Select on a phone.
export function SelectSheet<Value extends string>({
  value,
  onChange,
  onBlur,
  options,
  ...field
}: SelectProps<Value>) {
  const [isOpen, setIsOpen] = useState(false);

  function close() {
    setIsOpen(false);
    // Only now has the person left the field, not when the sheet took the focus.
    onBlur?.();
  }

  return (
    <>
      <PickerField
        {...field}
        value={options.find((option) => option.value === value)?.label ?? ""}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
      />
      <BottomSheet isOpen={isOpen} onClose={close} title={field.label}>
        <div className="grid gap-0.75">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={option.value === value}
              onClick={() => {
                onChange(option.value);
                close();
              }}
              className="pressable focus-ring flex min-h-14 items-center gap-3 rounded-sm bg-surface px-4 text-start first:rounded-t-lg last:rounded-b-lg aria-pressed:bg-brand-tint aria-pressed:font-bold aria-pressed:text-on-brand-tint"
            >
              {option.icon && <Icon name={option.icon} />}
              {option.label}
              {option.value === value && (
                <span className="ms-auto">
                  <Icon name="check" size={20} />
                </span>
              )}
            </button>
          ))}
        </div>
      </BottomSheet>
    </>
  );
}
