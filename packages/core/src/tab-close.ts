const nearestTab = (tab: HTMLElement) => {
  const tabs = [...tab.parentElement!.querySelectorAll<HTMLElement>("[role=tab]")];
  const index = tabs.indexOf(tab);
  return [...tabs.slice(index + 1), ...tabs.slice(0, index).toReversed()].find(
    (other) => !other.matches(":disabled, [aria-disabled=true]"),
  );
};

interface TabClosing {
  isControlled: boolean;
  close: () => void;
  apply: (change: () => void) => void;
}

export function closeTab(tab: HTMLElement, { isControlled, close, apply }: TabClosing) {
  const list = tab.closest("[role=tablist]")!;
  const hadFocus = tab.matches(":focus");
  const wasSelected = tab.ariaSelected === "true";
  const next = nearestTab(tab);
  const selected = () => list.querySelector<HTMLElement>("[role=tab][aria-selected=true]");
  const focusNext = () => {
    const target = wasSelected ? (selected() ?? next) : next;
    (target?.isConnected ? target : selected())?.focus();
  };
  apply(close);
  if (!tab.isConnected) {
    if (!next?.isConnected) return;
    if (wasSelected && !(isControlled && selected())) apply(() => next.click());
    if (hadFocus) focusNext();
    return;
  }
  if (!hadFocus) return;
  const removal = new MutationObserver(() => {
    if (tab.isConnected) return;
    removal.disconnect();
    if ((document.activeElement ?? document.body) === document.body) focusNext();
  });
  removal.observe(list, { childList: true, subtree: true });
}
