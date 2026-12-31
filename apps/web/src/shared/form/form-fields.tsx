import { useTranslation } from "@squirrel/i18n";
import {
  AmountInput,
  type AmountInputProps,
  FieldGroup,
  type FieldGroupProps,
  Select,
  type SelectProps,
  Switch,
  type SwitchProps,
  TextField,
  type TextFieldProps,
} from "@squirrel/ui";
import { useSelector } from "@tanstack/react-form";
import { useFieldContext } from "./form-context";
import { readFormError } from "./form-error";

// What the form fills in, so a screen does not.
type FromForm = "value" | "onChange" | "onBlur" | "error";

function useFieldError() {
  const { t } = useTranslation();
  const field = useFieldContext<unknown>();
  const issue: unknown = useSelector(field.store, ({ meta }) => meta.errors.at(0));

  return issue === undefined ? undefined : t(`form.${readFormError(issue) ?? "invalid"}`);
}

// The type check cannot see that a Switch stands on a text, so this says it at once.
function useValueField<Value extends string | boolean>(kind: "string" | "boolean") {
  const field = useFieldContext<Value>();
  if (typeof field.state.value !== kind) {
    throw new Error(`The field "${field.name}" needs a component for another kind of value`);
  }
  return field;
}

export function FormTextField(props: Omit<TextFieldProps, FromForm>) {
  const { state, handleChange, handleBlur } = useValueField<string>("string");
  return (
    <TextField
      {...props}
      value={state.value}
      onChange={handleChange}
      onBlur={handleBlur}
      error={useFieldError()}
    />
  );
}

export function FormAmountInput(props: Omit<AmountInputProps, FromForm>) {
  const { state, handleChange, handleBlur } = useValueField<string>("string");
  return (
    <AmountInput
      {...props}
      value={state.value}
      onChange={handleChange}
      onBlur={handleBlur}
      error={useFieldError()}
    />
  );
}

export function FormSelect<Value extends string>(props: Omit<SelectProps<Value>, FromForm>) {
  const { state, handleChange, handleBlur } = useValueField<Value | "">("string");
  return (
    <Select
      {...props}
      value={state.value}
      onChange={handleChange}
      onBlur={handleBlur}
      error={useFieldError()}
    />
  );
}

export function FormSwitch(props: Omit<SwitchProps, "isOn" | "onChange">) {
  const { state, handleChange } = useValueField<boolean>("boolean");
  return <Switch {...props} isOn={state.value} onChange={handleChange} />;
}

export function FormFieldGroup(props: Omit<FieldGroupProps, "error">) {
  return <FieldGroup {...props} error={useFieldError()} />;
}
