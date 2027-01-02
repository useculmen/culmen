const isInOpenList = ({ target }: Event) =>
  target instanceof HTMLOptionElement &&
  target.closest("select")?.matches(".culmen-native-select__input:open") === true;

const choose = (select: HTMLSelectElement, step: 1 | -1) => {
  const options = [...select.options];
  const offered = (step === 1 ? options : options.toReversed()).filter(
    (option) => option.selected || !(option.hidden || option.matches(":disabled")),
  );
  const next = offered[offered.findIndex(({ selected }) => selected) + 1];
  if (!next) return;
  next.selected = true;
  for (const type of ["input", "change"]) select.dispatchEvent(new Event(type, { bubbles: true }));
};

const answerArrows = (event: KeyboardEvent) => {
  const { target, key, defaultPrevented, isTrusted } = event;
  if (defaultPrevented || !isTrusted || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (key !== "ArrowDown" && key !== "ArrowUp") return;
  if (!(target instanceof HTMLSelectElement) || target.matches(":open")) return;
  if (!target.matches(".culmen-native-select__input")) return;
  if (getComputedStyle(target).appearance !== "base-select") return;
  if (!("showPicker" in HTMLSelectElement.prototype)) {
    if (event.altKey) return;
    event.preventDefault();
    choose(target, key === "ArrowDown" ? 1 : -1);
    return;
  }
  try {
    target.showPicker();
    event.preventDefault();
  } catch {}
};

export const keepListKeys = () => {
  if (!CSS.supports("appearance", "base-select")) return;
  for (const type of ["keydown", "keyup"])
    window.addEventListener(
      type,
      (event) => {
        if (isInOpenList(event)) event.stopImmediatePropagation();
      },
      true,
    );
  window.addEventListener("keydown", answerArrows);
};
