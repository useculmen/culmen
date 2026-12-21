const hoverDelay = 500;

export function watchHint(button: HTMLElement, show: (shown: boolean) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const hide = () => {
    clearTimeout(timer);
    show(false);
  };
  const open = () => {
    if (button.isConnected && button.getAttribute("aria-expanded") !== "true") show(true);
  };
  button.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    clearTimeout(timer);
    timer = setTimeout(open, hoverDelay);
  });
  button.addEventListener("pointerleave", hide);
  button.addEventListener("pointerdown", hide);
  button.addEventListener("click", hide);
  button.addEventListener("focus", () => {
    if (button.matches(":focus-visible")) open();
  });
  button.addEventListener("blur", hide);
  button.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hide();
  });
  return () => clearTimeout(timer);
}
