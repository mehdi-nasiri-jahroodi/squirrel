import { OverlayFrame, type OverlayProps } from "./overlay-frame";

export function FullScreenPanel(props: OverlayProps) {
  return <OverlayFrame shape="full_screen" {...props} />;
}
