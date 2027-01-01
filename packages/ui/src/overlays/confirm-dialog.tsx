import { useTranslation } from "@squirrel/i18n";
import { Button } from "../actions/button";
import { OverlayFrame, type OverlayProps } from "./overlay-frame";

export type ConfirmDialogProps = Pick<OverlayProps, "isOpen" | "onClose" | "title"> & {
  // What happens after yes, so nobody has to guess.
  description: string;
  confirmLabel: string;
  // "Cancel" if left out. Give another word when the question is about cancelling something.
  cancelLabel?: string;
  // Does not close by itself, because the action can fail.
  onConfirm: () => void;
  isDestructive?: boolean;
  isLoading?: boolean;
};

export function ConfirmDialog({
  confirmLabel,
  cancelLabel,
  onConfirm,
  onClose,
  isDestructive = false,
  isLoading = false,
  ...rest
}: ConfirmDialogProps) {
  const { t } = useTranslation();

  return (
    <OverlayFrame
      shape="small_dialog"
      isQuestion
      onClose={onClose}
      {...rest}
      actions={
        <>
          <Button size="large" variant="tonal" onClick={onClose}>
            {cancelLabel ?? t("ui.cancel.action")}
          </Button>
          <Button
            size="large"
            variant={isDestructive ? "destructive" : "filled"}
            isLoading={isLoading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
