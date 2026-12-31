import type { ReactNode } from "react";

export type AppFrameProps = {
  // A TopBar and a BottomBar. The width of the window decides which one is shown.
  topBar: ReactNode;
  bottomBar: ReactNode;
  children: ReactNode;
};

export function AppFrame({ topBar, bottomBar, children }: AppFrameProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="hidden md:block">{topBar}</div>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-6 md:px-8">{children}</main>
      {/* It floats, but has its own place at the end, so it never hides the last row. */}
      <div
        data-floating-bar
        className="sticky bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 mx-4 mb-4 md:hidden"
      >
        {bottomBar}
      </div>
    </div>
  );
}
