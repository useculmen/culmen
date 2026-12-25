const arrows = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

const isOnItem = ({ target }: Event) => target instanceof Element && target.matches("[data-item]");

export const isTreeMoveKey = (event: KeyboardEvent) =>
  arrows.has(event.key) &&
  event.altKey &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.shiftKey &&
  isOnItem(event);

export const hasOwnMenu = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest("a[href], input, textarea, [contenteditable]") !== null;

const isOnRow = ({ target }: Event) =>
  target instanceof Element && target.closest("[data-item]") !== null;

export const holdTreeKeys = (root: HTMLElement) => {
  let held: Event[] = [];
  const hold = (event: Event) => {
    event.preventDefault();
    held.push(event);
  };
  const holdKey = (event: KeyboardEvent) => {
    if (isTreeMoveKey(event)) hold(event);
  };
  const holdMenu = (event: MouseEvent) => {
    if (!event.defaultPrevented && isOnRow(event) && !hasOwnMenu(event.target)) hold(event);
  };
  root.addEventListener("keydown", holdKey, true);
  root.addEventListener("contextmenu", holdMenu);
  return () => {
    root.removeEventListener("keydown", holdKey, true);
    root.removeEventListener("contextmenu", holdMenu);
    const events = held;
    held = [];
    return events;
  };
};
