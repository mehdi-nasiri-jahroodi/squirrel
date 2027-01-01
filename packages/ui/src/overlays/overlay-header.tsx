import { useTranslation } from "@squirrel/i18n";
import { Dialog } from "radix-ui";
import { IconButton } from "../actions/icon-button";
import type { OverlayShape } from "./overlay-frame";

type OverlayHeaderProps = { shape: OverlayShape; title: string; hasClose: boolean };

export function OverlayHeader({ shape, title, hasClose }: OverlayHeaderProps) {
  const { t } = useTranslation();

  if (shape === "full_screen") {
    return (
      <header className="-mx-2 grid grid-cols-[3rem_1fr_3rem] items-center">
        <Dialog.Close asChild>
          <IconButton icon="close" label={t("ui.close.action")} />
        </Dialog.Close>
        <Dialog.Title className="text-center text-lg font-bold">{title}</Dialog.Title>
      </header>
    );
  }

  if (shape === "sheet" || shape === "tall_sheet") {
    return (
      <header className="grid">
        {/* The short line at the top of a sheet is also its close button. */}
        <Dialog.Close
          aria-label={t("ui.close.action")}
          className="focus-ring grid h-11 w-24 cursor-pointer place-items-center justify-self-center rounded-md"
        >
          <span className="h-1 w-9 rounded-full bg-text-muted" />
        </Dialog.Close>
        <Dialog.Title className="text-xl font-bold">{title}</Dialog.Title>
      </header>
    );
  }

  return (
    <header className="flex items-start justify-between gap-4">
      <Dialog.Title className="py-2 text-2xl font-bold">{title}</Dialog.Title>
      {hasClose && (
        <Dialog.Close asChild>
          <IconButton icon="close" label={t("ui.close.action")} />
        </Dialog.Close>
      )}
    </header>
  );
}
