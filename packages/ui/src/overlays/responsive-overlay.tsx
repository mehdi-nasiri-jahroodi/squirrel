import { OverlayFrame, type OverlayProps } from "./overlay-frame";
import { useIsPhone } from "./use-is-phone";

const PHONE_SHAPES = { full_screen: "full_screen", sheet: "sheet" } as const;
const WEB_SHAPES = { small: "small_dialog", wide: "wide_dialog" } as const;

export type ResponsiveOverlayProps = OverlayProps & {
  phone?: keyof typeof PHONE_SHAPES;
  web?: keyof typeof WEB_SHAPES;
};

// A dialog on the web, and a full screen or a sheet on a phone.
export function ResponsiveOverlay({
  phone = "full_screen",
  web = "wide",
  ...rest
}: ResponsiveOverlayProps) {
  return <OverlayFrame shape={useIsPhone() ? PHONE_SHAPES[phone] : WEB_SHAPES[web]} {...rest} />;
}
