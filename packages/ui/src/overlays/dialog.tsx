import { OverlayFrame, type OverlayProps } from "./overlay-frame";

export type DialogProps = OverlayProps & { size?: "small" | "wide" };

export function Dialog({ size = "small", ...rest }: DialogProps) {
  return <OverlayFrame shape={size === "wide" ? "wide_dialog" : "small_dialog"} {...rest} />;
}
