import type { ReactNode } from "react";

const VARIANT_CLASSES = {
  brand: "rounded-2xl bg-brand p-6 text-on-brand [--focus-color:var(--color-on-brand)]",
  tint: "rounded-xl bg-brand-tint p-5 text-on-brand-tint",
  neutral: "rounded-xl bg-surface p-5",
};

export type CardProps = { variant?: keyof typeof VARIANT_CLASSES; children: ReactNode };

export function Card({ variant = "neutral", children }: CardProps) {
  return <div className={VARIANT_CLASSES[variant]}>{children}</div>;
}
