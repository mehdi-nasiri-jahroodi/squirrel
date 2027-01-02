// For a button that disappears after a click and would take the focus with it.
export const focusPage = (button: HTMLElement) =>
  button.closest("main")?.focus({ preventScroll: true });
