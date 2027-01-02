import { currencySymbol, emptyAmount, useTranslation } from "@squirrel/i18n";
import { type Currency, MIN_PASSWORD_LENGTH } from "@squirrel/schemas";
import {
  AmountInput,
  type AmountInputProps,
  DateField,
  type DateFieldProps,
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
import { useState } from "react";
import { type AmountRefusal, changeAmountText } from "./change-amount-text";
import { useFieldContext } from "./form-context";
import { readFormError } from "./form-error";

// What the form fills in, so a screen does not.
type FromForm = "value" | "onChange" | "onBlur" | "error";

function useFieldError() {
  const { t } = useTranslation();
  const field = useFieldContext<unknown>();
  const issue: unknown = useSelector(field.store, ({ meta }) => meta.errors.at(0));

  return issue === undefined
    ? undefined
    : t(`form.${readFormError(issue) ?? "invalid"}`, { minLength: MIN_PASSWORD_LENGTH });
}

// The type check cannot see that a Switch stands on a text, so this says it at once.
function useValueField<Value extends string | boolean>(kind: "string" | "boolean") {
  const field = useFieldContext<Value>();
  if (typeof field.state.value !== kind) {
    throw new Error(`The field "${field.name}" needs a component for another kind of value`);
  }
  return field;
}

// Omit alone would merge the kinds of a TextField into one.
type WithoutForm<Props> = Props extends unknown ? Omit<Props, FromForm> : never;

type FormTextFieldProps = WithoutForm<TextFieldProps> & {
  // What only the API can know, such as an email address that is taken.
  answerError?: string | undefined;
};

export function FormTextField({ answerError, ...props }: FormTextFieldProps) {
  const { name, state, handleChange, handleBlur } = useValueField<string>("string");
  const error = useFieldError() ?? answerError;
  return (
    <TextField
      // Also helps a password manager to recognize the field.
      name={name}
      {...props}
      value={state.value}
      onChange={handleChange}
      onBlur={handleBlur}
      error={error}
    />
  );
}

type FormAmountInputProps = Omit<
  AmountInputProps,
  FromForm | "currencySymbol" | "placeholder" | "hint"
> & {
  currency: Currency;
  // Whether the switch for money back is on. Without it, a pasted minus is refused.
  isRefund: boolean;
  // When the hint about that switch appears.
  onMinusRefused?: () => void;
  // In place of the hint about that switch, for a form without one.
  minusHint?: string;
};

export function FormAmountInput({
  currency,
  isRefund,
  onMinusRefused,
  minusHint,
  ...props
}: FormAmountInputProps) {
  const { t, i18n } = useTranslation();
  const { state, handleChange, handleBlur } = useValueField<string>("string");
  // Someone who means 1,250 or -25 must learn why it does not appear.
  const [refusal, setRefusal] = useState<AmountRefusal>();
  // Turning the switch on answers the hint about it.
  const shownRefusal = refusal === "minus" && isRefund ? undefined : refusal;

  function readHint() {
    if (!shownRefusal) return undefined;
    return shownRefusal === "minus" && minusHint ? minusHint : t(`form.${shownRefusal}_hint`);
  }

  function changeText(typed: string) {
    const change = changeAmountText(state.value, typed, currency, isRefund);
    if (change.refusal) setRefusal(change.refusal);
    if (change.refusal === "minus") onMinusRefused?.();
    if (!change.refusal && change.text !== state.value) {
      setRefusal(undefined);
      handleChange(change.text);
    }
  }

  return (
    <AmountInput
      {...props}
      currencySymbol={currencySymbol(currency, i18n.language)}
      placeholder={emptyAmount(currency, i18n.language)}
      value={state.value}
      onChange={changeText}
      hint={readHint()}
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

export function FormDateField(props: Omit<DateFieldProps, FromForm>) {
  const { state, handleChange, handleBlur } = useValueField<string>("string");
  return (
    <DateField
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
