const cardOf = (node: Node | null) =>
  node instanceof HTMLElement && node.matches("[data-card]") ? node : null;

const nextTo = ({ nextSibling, previousSibling }: MutationRecord) => {
  for (let node = nextSibling; node; node = node.nextSibling)
    if (cardOf(node)?.isConnected) return cardOf(node);
  for (let node = previousSibling; node; node = node.previousSibling)
    if (cardOf(node)?.isConnected) return cardOf(node);
  return null;
};

export const keepBoardFocus = (root: HTMLElement) => {
  const { ownerDocument: page } = root;
  let held: HTMLElement | null = null;
  const enter = ({ target }: FocusEvent) => {
    held = (target as Element).closest<HTMLElement>("[data-card]");
  };
  const leave = () =>
    setTimeout(() => {
      if (!held?.contains(page.activeElement)) held = null;
    });
  const watch = new MutationObserver((records) => {
    const last = held;
    if (!last || root.contains(last)) return;
    const id = CSS.escape(last.dataset["card"]!);
    if (root.querySelector(`[data-card="${id}"]`) || page.activeElement !== page.body) return;
    const removal = records.find(({ removedNodes }) => [...removedNodes].includes(last));
    const next = removal && nextTo(removal);
    next?.querySelector<HTMLElement>(".culmen-board__handle")?.focus();
  });
  root.addEventListener("focusin", enter);
  root.addEventListener("focusout", leave);
  watch.observe(root, { childList: true, subtree: true });
  return () => {
    watch.disconnect();
    root.removeEventListener("focusin", enter);
    root.removeEventListener("focusout", leave);
  };
};
