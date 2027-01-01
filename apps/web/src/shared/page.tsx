import { type ReactNode, useEffect, useRef } from "react";

let lastTitle: string | undefined;

type PageProps = {
  // For the browser tab and for screen readers.
  title: string;
  // Without the margins and the narrow column.
  isFullScreen?: boolean;
  children: ReactNode;
};

// Every page of the app. The browser announces a new page only when it loads one, so this does it
// when the router changes the page.
export function Page({ title, isFullScreen = false, children }: PageProps) {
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
      className={`outline-none ${isFullScreen ? "" : "mx-auto grid max-w-lg gap-6 p-6"}`}
    >
      {children}
    </main>
  );
}
