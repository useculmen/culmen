let pressedOn: EventTarget | undefined;

if (typeof window !== "undefined")
  window.addEventListener("keydown", (event) => (pressedOn = event.composedPath()[0]), true);

const ignore = (event: KeyboardEvent) => {
  if (event.key === "Enter" && event.composedPath()[0] !== pressedOn) event.preventDefault();
};

export const ignoreEarlierEnter = (popup: HTMLElement | null) => {
  popup?.addEventListener("keypress", ignore, true);
};
