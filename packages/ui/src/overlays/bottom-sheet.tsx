import { OverlayFrame, type OverlayProps } from "./overlay-frame";

export type BottomSheetProps = OverlayProps & {
  // Nearly the full height, also with little content.
  isTall?: boolean;
};

export function BottomSheet({ isTall = false, ...rest }: BottomSheetProps) {
  return <OverlayFrame shape={isTall ? "tall_sheet" : "sheet"} {...rest} />;
}
