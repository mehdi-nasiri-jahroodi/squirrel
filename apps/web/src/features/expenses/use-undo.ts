import { RequestError, UnclearSaveError } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { type ToastMessage, useToast } from "@squirrel/ui";
import { useFailureToast } from "../../shared/use-failure-toast";

type Undoing = {
  // Is told whether an earlier try may have worked already.
  request: (mayBeSaved: boolean) => Promise<unknown>;
  describeDone: () => Pick<ToastMessage, "title" | "text">;
  unclearText: string;
  // When someone else was faster, so that undoing would take back their change.
  tooLate: { code: RequestError["code"]; text: string };
};

// The button "Undo" of a message. What became of it is said in the next message, and after a lost
// answer that one offers to try again.
export function useUndo() {
  const { t } = useTranslation();
  const showToast = useToast();
  const sayWhatFailed = useFailureToast();

  async function run(undoing: Undoing, mayBeSaved: boolean) {
    const { request, describeDone, unclearText, tooLate } = undoing;
    try {
      await request(mayBeSaved);
      showToast(describeDone());
    } catch (cause) {
      if (cause instanceof UnclearSaveError) {
        showToast({
          title: unclearText,
          text: t("expense_form.undo_again.text"),
          action: {
            label: t("expense_form.try_again.action"),
            onClick: () => void run(undoing, true),
          },
        });
      } else if (cause instanceof RequestError && cause.code === tooLate.code) {
        showToast({ title: tooLate.text });
      } else sayWhatFailed(cause);
    }
  }

  return (undoing: Undoing) => ({
    label: t("expense_form.undo.action"),
    onClick: () => void run(undoing, false),
  });
}
