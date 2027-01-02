import { isComposingKey } from "./composing.ts";
import { tabbable } from "./tabbable.ts";

const wholeScreen = "(max-width: 40rem)";

const besideThePage = "(min-width: 64rem)";

const writingField = '[autofocus], textarea, [contenteditable="true"]';

export function enterChatPanel(panel: HTMLElement) {
  const active = document.activeElement;
  const opener = active instanceof HTMLElement && active !== document.body ? active : undefined;
  const field = matchMedia("(pointer: coarse)").matches
    ? undefined
    : tabbable(panel).find((control) => control.matches(writingField));
  (field ?? panel).focus({ preventScroll: true });
  return opener;
}

export function leaveChatPanel(
  panel: HTMLElement,
  launcher: HTMLElement,
  opener: HTMLElement | undefined,
) {
  const active = document.activeElement;
  if (active !== document.body && !panel.contains(active)) return;
  const isShown = opener?.isConnected && opener.checkVisibility({ visibilityProperty: true });
  (isShown ? opener! : launcher).focus({ preventScroll: true });
}

export function watchChatPanel(panel: HTMLElement, onEscape: (event: KeyboardEvent) => void) {
  const stopping = new AbortController();
  const { signal } = stopping;
  const covers = matchMedia(wholeScreen);
  const screen = window.visualViewport;

  const followCover = () => {
    if (covers.matches) panel.setAttribute("aria-modal", "true");
    else panel.removeAttribute("aria-modal");
  };

  const followKeyboard = () => {
    const hidden = screen
      ? document.documentElement.clientHeight - screen.height - screen.offsetTop
      : 0;
    if (!screen || screen.scale !== 1 || hidden < 1) {
      panel.style.removeProperty("--culmen-chat-widget-visible");
      panel.style.removeProperty("--culmen-chat-widget-keyboard");
      return;
    }
    panel.style.setProperty("--culmen-chat-widget-visible", `${screen.height}px`);
    panel.style.setProperty("--culmen-chat-widget-keyboard", `${hidden}px`);
  };

  const isDocked = () =>
    panel.parentElement?.dataset["view"] === "side" && matchMedia(besideThePage).matches;

  const keepFocus = (event: KeyboardEvent) => {
    const controls = tabbable(panel);
    const [first, last] = [controls[0], controls.at(-1)];
    const active = document.activeElement;
    const isLeaving = event.shiftKey ? active === first || active === panel : active === last;
    if (!isLeaving) return;
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  };

  let focused: Element | null = panel.contains(document.activeElement)
    ? document.activeElement
    : null;
  const removals = new MutationObserver(() => {
    if (!focused || focused.isConnected) return;
    focused = null;
    if (document.activeElement === document.body) panel.focus({ preventScroll: true });
  });
  removals.observe(panel, { childList: true, subtree: true });
  panel.addEventListener(
    "focusin",
    (event) => {
      focused = event.target as Element;
    },
    { signal },
  );

  panel.addEventListener(
    "focusout",
    ({ target }) => {
      queueMicrotask(() => {
        if (focused === target && focused?.isConnected && document.activeElement !== focused)
          focused = null;
      });
    },
    { signal },
  );

  document.addEventListener(
    "keydown",
    (event) => {
      const { target } = event;
      if (!(target instanceof Element) || event.defaultPrevented || isComposingKey(event)) return;
      if (panel.contains(target)) {
        if (event.key === "Escape" && !isDocked()) onEscape(event);
        if (event.key === "Tab" && covers.matches) keepFocus(event);
      } else if (event.key === "Tab" && covers.matches && !target.closest("[popover], dialog")) {
        event.preventDefault();
        (tabbable(panel)[0] ?? panel).focus();
      }
    },
    { signal },
  );
  covers.addEventListener("change", followCover, { signal });
  screen?.addEventListener("resize", followKeyboard, { signal });
  screen?.addEventListener("scroll", followKeyboard, { signal });
  followCover();
  followKeyboard();

  return () => {
    stopping.abort();
    removals.disconnect();
    panel.removeAttribute("aria-modal");
  };
}
