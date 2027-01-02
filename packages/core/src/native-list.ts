const isInOpenList = ({ target }: Event) =>
  target instanceof HTMLOptionElement &&
  target.closest("select")?.matches(".culmen-native-select__input:open") === true;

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
};
