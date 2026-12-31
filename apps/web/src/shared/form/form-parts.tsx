import { useTranslation } from "@squirrel/i18n";
import { Banner, Button, useToast } from "@squirrel/ui";
import { useSelector } from "@tanstack/react-form";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useFormContext } from "./form-context";
import { type FormError, readFormError } from "./form-error";

// A rule about several fields together has no field of its own, so its error is found under "".
function readRuleError(errors: unknown) {
  const issues: unknown = errors instanceof Object && "" in errors ? errors[""] : undefined;
  return readFormError(Array.isArray(issues) ? issues.at(0) : undefined);
}

type Problem = FormError | "form_invalid" | "save_failed";

// Above the fields: what belongs to the whole form and not to one field.
function FormProblem({ problem }: { problem: Problem }) {
  const { t } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus(), []);

  return (
    <div ref={box} role="alert" tabIndex={-1} className="focus-ring rounded-lg">
      <Banner icon="error" title={t(`form.${problem}`)} />
    </div>
  );
}

type FormProps = {
  // Connects the form with its save button, which often stands outside of it.
  id: string;
  children: ReactNode;
};

export function Form({ id, children }: FormProps) {
  const { t } = useTranslation();
  const showToast = useToast();
  const form = useFormContext();
  const isValid = useSelector(form.store, (state) => state.isValid);
  const [problem, setProblem] = useState<Problem | null>(null);
  // An error leaves as soon as it is corrected.
  const isShown = problem === "save_failed" || !isValid;

  async function submit(element: HTMLFormElement) {
    // Also for a form with two save buttons.
    if (form.state.isSubmitting) return;
    setProblem(null);
    try {
      await form.handleSubmit();
    } catch {
      if (element.isConnected) setProblem("save_failed");
      // The form was closed while it was saving.
      else showToast({ title: t("form.save_failed") });
      return;
    }
    if (form.state.isValid) return;

    const field = element.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid]");
    if (field) field.focus();
    // Saving never fails without a word.
    else setProblem(readRuleError(form.state.errorMap.onDynamic) ?? "form_invalid");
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
      className="grid gap-5"
    >
      {problem && isShown && <FormProblem problem={problem} />}
      {children}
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
