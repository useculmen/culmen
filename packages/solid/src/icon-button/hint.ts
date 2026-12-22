const hoverDelay = 500;
const groupWindow = 400;

let lastHiddenAt = Number.NEGATIVE_INFINITY;

export function watchHint(button: HTMLElement, show: (shown: boolean) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let shown = false;
  const hide = () => {
    clearTimeout(timer);
    if (shown) lastHiddenAt = performance.now();
    shown = false;
    show(false);
  };
  const open = () => {
    if (button.isConnected && button.getAttribute("aria-expanded") !== "true") {
      shown = true;
      show(true);
    }
  };
  button.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    clearTimeout(timer);
    const follows = performance.now() - lastHiddenAt < groupWindow;
    timer = setTimeout(open, follows ? 0 : hoverDelay);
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
