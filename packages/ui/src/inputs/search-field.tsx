import { useTranslation } from "@squirrel/i18n";
import { type RefObject, useRef } from "react";
import { IconButton } from "../actions/icon-button";
import { Icon } from "../icons/icon";

export type SearchFieldProps = {
  // Also shown in the empty field.
  label: string;
  value: string;
  onChange: (value: string) => void;
  // For a button elsewhere that opens the search and puts the focus here.
  inputRef?: RefObject<HTMLInputElement | null>;
};

export function SearchField({ label, value, onChange, inputRef }: SearchFieldProps) {
  const { t } = useTranslation();
  const ownRef = useRef<HTMLInputElement>(null);
  const input = inputRef ?? ownRef;

  function clear() {
    onChange("");
    input.current?.focus();
  }

  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-s-4 top-3 text-text">
        <Icon name="search" />
      </span>
      <input
        ref={input}
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="focus-ring min-h-12 w-full rounded-full bg-surface text-text ps-13 pe-12 placeholder:text-text-muted [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <span className="absolute inset-e-0 top-0">
          <IconButton icon="close" label={t("ui.clear.action")} onClick={clear} />
        </span>
      )}
    </div>
  );
}
