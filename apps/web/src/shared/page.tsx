import { type ReactNode, useEffect, useRef } from "react";

let lastTitle: string | undefined;

const WIDTH_CLASSES = {
  narrow: "mx-auto grid max-w-lg gap-6 p-6",
  // Room for two columns beside each other.
  wide: "mx-auto grid max-w-5xl gap-6 px-4 py-8 md:px-6 lg:py-16",
  // Inside the AppFrame, which has the margins.
  in_frame: "grid grid-cols-[minmax(0,1fr)] gap-6",
  in_frame_narrow: "mx-auto grid max-w-lg grid-cols-[minmax(0,1fr)] gap-6",
  // Without margins, for a page with its own layout.
  full_screen: "",
};

type PageProps = {
  // For the browser tab and for screen readers.
  title: string;
  width?: keyof typeof WIDTH_CLASSES;
  children: ReactNode;
};

// Every page of the app. The browser announces a new page only when it loads one, so this does it
// when the router changes the page.
export function Page({ title, width = "narrow", children }: PageProps) {
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    document.title = `${title} · Squirrel`;
    // The first page after loading is announced by the browser itself.
    if (lastTitle !== undefined && lastTitle !== title) main.current?.focus();
    lastTitle = title;
  }, [title]);

  return (
    <main
      ref={main}
      tabIndex={-1}
      aria-label={title}
      className={`outline-none ${WIDTH_CLASSES[width]}`}
    >
      {children}
    </main>
  );
}
