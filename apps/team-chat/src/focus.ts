export const isFocusLost = () => {
  const { activeElement } = document;
  return !activeElement || activeElement === document.body || !activeElement.checkVisibility();
};

export const focusOn = (element: HTMLElement | null) => {
  if (!element) return;
  if (!element.hasAttribute("tabindex")) element.tabIndex = -1;
  element.focus({ preventScroll: true });
};

export const headingOnScreen = () =>
  document.querySelector<HTMLElement>(".thread h2") ?? document.querySelector<HTMLElement>("h1");

export const messageRow = (id: string) =>
  document.querySelector<HTMLElement>(`.messages [data-key="${CSS.escape(id)}"]`);
