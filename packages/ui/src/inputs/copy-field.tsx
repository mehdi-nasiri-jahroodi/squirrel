import { useTranslation } from "@squirrel/i18n";
import { useRef, useState } from "react";
import { IconButton } from "../actions/icon-button";
import { Field } from "./field";

export type CopyFieldProps = {
  label: string;
  // A link or a code. It is always written from left to right.
  value: string;
  help?: string;
};

// Shows something to take to another app, with a button that copies it.
export function CopyField({ label, value, help }: CopyFieldProps) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<{ of: string; isCopied: boolean } | null>(null);
  // Another value has not been copied yet.
  const isCopied = result?.of === value ? result.isCopied : undefined;

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setResult({ of: value, isCopied: true });
    } catch {
      // Some browsers inside other apps do not allow it.
      input.current?.select();
      setResult({ of: value, isCopied: false });
    }
  }

  return (
    <>
      <Field
        label={label}
        help={help}
        error={isCopied === false ? t("ui.copy.error") : undefined}
        trailingAction={
          <IconButton
            icon={isCopied ? "check" : "content_copy"}
            label={t("ui.copy.action")}
            onClick={() => void copy()}
          />
        }
      >
        {({ id, className, description }) => (
          <input
            ref={input}
            id={id}
            aria-describedby={description["aria-describedby"]}
            readOnly
            dir="ltr"
            value={value}
            onFocus={(event) => event.target.select()}
            className={`${className} truncate`}
          />
        )}
      </Field>
      <span role="status" className="sr-only">
        {isCopied && t("ui.copy.text")}
      </span>
    </>
  );
}
