import { createFormHook, revalidateLogic } from "@tanstack/react-form";
import { fieldContext, formContext } from "./form-context";
import {
  FormAmountInput,
  FormDateField,
  FormFieldGroup,
  FormSelect,
  FormSwitch,
  FormTextField,
} from "./form-fields";
import { Form, SaveButton } from "./form-parts";

// Every form of the app starts here. A new kind of field is one new line.
export const { useAppForm, withForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField: FormTextField,
    AmountInput: FormAmountInput,
    DateField: FormDateField,
    Select: FormSelect,
    Switch: FormSwitch,
    Group: FormFieldGroup,
  },
  formComponents: { Form, SaveButton },
});

// Nothing is red while someone types for the first time. After the first try to save, an error
// leaves as soon as it is corrected. The schema belongs in validators.onDynamic.
export const checkOnSave = revalidateLogic();
