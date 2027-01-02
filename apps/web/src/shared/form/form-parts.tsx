import { useTranslation } from "@squirrel/i18n";
import { Banner, Button, useToast } from "@squirrel/ui";
import { useSelector } from "@tanstack/react-form";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useFormContext } from "./form-context";
import { type FormError, readFormError } from "./form-error";

// A rule about several fields together has no field of its own, so its error is found under "".
function readRuleError(errors: unknown) {
  const issues: unknown = errors instanceof Object && "" in errors ? errors[""] : undefined;
  return readFormError(Array.isArray(issues) ? issues.at(0) : undefined);
}

const LAYOUT_CLASSES = {
  stacked: "grid gap-5",
  // The first row of a Table: each field stands under the title of its column.
  table_row: "table-columns",
};

// Above the fields: what belongs to the whole form and not to one field.
function FormProblem({
  text,
  cause,
  layout,
}: {
  text: string;
  cause?: unknown;
  layout: keyof typeof LAYOUT_CLASSES;
}) {
  const box = useRef<HTMLDivElement>(null);
  // Also when trying again fails with the same words.
  useEffect(() => box.current?.focus(), [cause]);

  return (
    <div
      ref={box}
      role="alert"
      tabIndex={-1}
      className={`focus-ring rounded-lg ${layout === "table_row" ? "col-span-full mx-1.5 mb-2" : ""}`}
    >
      <Banner icon="error" title={text} />
    </div>
  );
}

function focusWrongField(form: HTMLFormElement, name?: string) {
  const ofName = name ? `[name="${name}"]` : "";
  const field = form.querySelector<HTMLElement>(
    `${ofName}[aria-invalid=true], ${ofName}[data-invalid]`,
  );
  field?.focus();
  return field !== null;
}

type FormProps = {
  // Connects the form with its save button, which often stands outside of it.
  id: string;
  // The text for a failed save. Without one, the form says that it could not be saved.
  describeFailure?: (cause: unknown) => string | undefined;
  // The name of the field that shows a failed save itself, such as an email address that is taken.
  findFailedField?: (cause: unknown) => string | undefined;
  // A failure that does not come from saving, such as a failed delete. It stays until the screen takes
  // it away.
  otherFailure?: unknown;
  // Nothing can be changed, for example while it is not clear whether it is saved.
  isLocked?: boolean;
  layout?: keyof typeof LAYOUT_CLASSES;
  // Buttons that stand among the fields. They can still be used while the fields are locked.
  actions?: ReactNode;
  children: ReactNode;
};

export function Form({
  id,
  describeFailure,
  findFailedField,
  otherFailure,
  isLocked = false,
  layout = "stacked",
  actions,
  children,
}: FormProps) {
  const { t } = useTranslation();
  const showToast = useToast();
  const readFailure = (cause: unknown) => describeFailure?.(cause) ?? t("form.save_failed");
  const form = useFormContext();
  const isValid = useSelector(form.store, (state) => state.isValid);
  const [problem, setProblem] = useState<{ text: string; isFailedSave: boolean } | null>(null);
  // An error leaves as soon as it is corrected.
  const isShown = problem?.isFailedSave || !isValid;

  const fields = useRef<HTMLFieldSetElement>(null);
  // A locked field loses the focus. The save button keeps it inside the dialog.
  useLayoutEffect(() => {
    const group = fields.current;
    if (!isLocked || !group?.contains(document.activeElement)) return;
    const controls = [...(group.form?.elements ?? [])];
    controls
      .filter((control) => control instanceof HTMLButtonElement)
      .find(({ type }) => type === "submit")
      ?.focus();
  }, [isLocked]);

  async function submit(element: HTMLFormElement) {
    // Also for a form with two save buttons.
    if (form.state.isSubmitting) return;
    setProblem(null);
    try {
      await form.handleSubmit();
    } catch (cause) {
      const text = readFailure(cause);
      const failedField = findFailedField?.(cause);
      // The form was closed while it was saving.
      if (!element.isConnected) showToast({ title: text });
      // Any other wrong field was changed while waiting and does not explain the failure.
      else if (!failedField || !focusWrongField(element, failedField)) {
        setProblem({ text, isFailedSave: true });
      }
      return;
    }
    if (form.state.isValid || focusWrongField(element)) return;

    // Saving never fails without a word.
    const error: FormError | "form_invalid" =
      readRuleError(form.state.errorMap.onDynamic) ?? "form_invalid";
    setProblem({ text: t(`form.${error}`), isFailedSave: false });
  }

  return (
    <form
      id={id}
      // Our own messages instead of the browser's.
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        // A form in a dialog must not also send the form its button stands in.
        event.stopPropagation();
        void submit(event.currentTarget);
      }}
      className={LAYOUT_CLASSES[layout]}
    >
      {otherFailure !== undefined && (
        <FormProblem text={readFailure(otherFailure)} cause={otherFailure} layout={layout} />
      )}
      {problem && isShown && <FormProblem text={problem.text} layout={layout} />}
      {/* Locks every field inside, also one that is added later. */}
      <fieldset ref={fields} role="presentation" disabled={isLocked} className="contents">
        {children}
      </fieldset>
      {actions}
    </form>
  );
}

type SaveButtonProps = { formId: string; children: ReactNode };

export function SaveButton({ formId, children }: SaveButtonProps) {
  const form = useFormContext();

  return (
    <form.Subscribe selector={({ isSubmitting }) => isSubmitting}>
      {(isSubmitting) => (
        <Button type="submit" size="large" form={formId} isLoading={isSubmitting}>
          {children}
        </Button>
      )}
    </form.Subscribe>
  );
}
