import type { ReactNode } from "react";
import { Card } from "../surfaces/card";

const KIND_CLASSES = {
  // Inside a page: the panel is as high as its content.
  page: {
    layout: "gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:items-start lg:gap-12",
    panel: "",
    content: "",
  },
  // The whole window, without navigation, such as signing in.
  full_screen: {
    // On a phone, the panel is as high as its content, so a form below it stays in view.
    layout: "min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1 lg:p-6",
    // The color behind the card fills its upper corners, where a phone has no margin.
    panel: "rounded-b-2xl bg-brand lg:rounded-2xl",
    content: "w-full max-w-lg justify-self-center p-6 lg:self-center",
  },
};

export type SplitLayoutProps = {
  kind?: keyof typeof KIND_CLASSES;
  // On the brand color.
  panel: ReactNode;
  children: ReactNode;
};

// Beside each other in a wide window, below each other in a narrow one.
export function SplitLayout({ kind = "page", panel, children }: SplitLayoutProps) {
  const classes = KIND_CLASSES[kind];

  return (
    <div className={`grid grid-cols-[minmax(0,1fr)] ${classes.layout}`}>
      <div className={`grid grid-cols-[minmax(0,1fr)] ${classes.panel}`}>
        <Card variant="brand">{panel}</Card>
      </div>
      <div className={`min-w-0 ${classes.content}`}>{children}</div>
    </div>
  );
}
