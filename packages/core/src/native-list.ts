const isInOpenList = ({ target }: Event) =>
  target instanceof HTMLOptionElement &&
  target.closest("select")?.matches(".culmen-native-select__input:open") === true;

const openWithArrows = (event: KeyboardEvent) => {
  const { target, key, defaultPrevented, isTrusted } = event;
  if (defaultPrevented || !isTrusted || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (key !== "ArrowDown" && key !== "ArrowUp") return;
  if (!(target instanceof HTMLSelectElement) || target.matches(":open")) return;
  if (!target.matches(".culmen-native-select__input")) return;
  if (getComputedStyle(target).appearance !== "base-select") return;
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
  window.addEventListener("keydown", openWithArrows);
};
