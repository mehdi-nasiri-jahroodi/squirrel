import type { ComponentProps } from "react";

export type TextLinkProps = Omit<ComponentProps<"a">, "className">;

// A link between words or below a form. The app connects it with its router.
export function TextLink(props: TextLinkProps) {
  return (
    <a
      {...props}
      className="focus-ring rounded-md font-bold text-brand-text underline-offset-4 hover:underline"
    />
  );
}
