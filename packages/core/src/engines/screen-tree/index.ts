import { isComposingKey } from "../../composing.ts";
import {
  behindDialog,
  type ScreenBox,
  type ScreenInput,
  type ScreenNode,
} from "../../live-view.ts";
import { keepEqual } from "../../keep-equal.ts";

const settleTime = 1000;

const createSettling = (apply: () => void) => {
  let editedAt = Number.NEGATIVE_INFINITY;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const settle = () => {
    clearTimeout(timer);
    const left = editedAt + settleTime - performance.now();
    if (left <= 0) apply();
    else timer = setTimeout(settle, left);
  };
  return {
    settle,
    edited: () => {
      editedAt = performance.now();
      settle();
    },
    stop: () => clearTimeout(timer),
  };
};

export const isScreenRole = (roles: readonly string[], { role }: Pick<ScreenNode, "role">) =>
  roles.includes(role);

export const screenControl = (node: ScreenNode) => {
  if (isScreenRole(["button", "link"], node)) return "press";
  if (isScreenRole(["textbox", "searchbox", "combobox"], node)) return "field";
  if (isScreenRole(["checkbox", "switch", "radio"], node)) return "check";
  return "plain";
};

const named = [
  "heading",
  "text",
  "cell",
  "columnheader",
  "rowheader",
  "listitem",
  "alert",
  "status",
];

export const isScreenText = (node: ScreenNode) =>
  isScreenRole(named, node) && !node.children?.length;

export const screenPlace = (box: ScreenBox | undefined) =>
  box && {
    "--culmen-live-view-node-x": `${box.x}`,
    "--culmen-live-view-node-y": `${box.y}`,
    "--culmen-live-view-node-width": `${box.width}`,
    "--culmen-live-view-node-height": `${box.height}`,
  };

export const screenFlag = (value: boolean | undefined) =>
  value === undefined ? undefined : (`${value}` as const);

export interface ShownScreen {
  given: readonly ScreenNode[];
  tree: readonly ScreenNode[];
  behind: ReadonlySet<string>;
}

const isSameSet = (last: ReadonlySet<string>, next: ReadonlySet<string>) =>
  last.size === next.size && [...next].every((id) => last.has(id));

export const keepBehind = (
  last: ReadonlySet<string> | undefined,
  tree: readonly ScreenNode[],
): ReadonlySet<string> => {
  const behind = behindDialog(tree);
  return last && isSameSet(last, behind) ? last : behind;
};

export const showScreen = (
  last: ShownScreen | undefined,
  given: readonly ScreenNode[],
): ShownScreen => {
  const tree = keepEqual(last?.tree, given);
  if (last && tree === last.tree) return { ...last, given };
  return { given, tree, behind: keepBehind(last?.behind, tree) };
};

interface FieldValue {
  value?: string | undefined;
  secret?: boolean | undefined;
}

export type ScreenField = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export function createScreenField() {
  let shown: { field: ScreenField; node: FieldValue } | undefined;
  const { edited, settle, stop } = createSettling(() => {
    if (!shown) return;
    const { field, node } = shown;
    const { value = "" } = node;
    const isUnknown = node.secret && node.value === undefined;
    if (!isUnknown && field.value !== value) field.value = value;
  });
  return {
    show: (field: ScreenField, node: FieldValue) => {
      shown = { field, node };
      settle();
    },
    edited,
    stop,
  };
}

export function createScreenCheck() {
  let box: HTMLInputElement | undefined;
  let isChosen = false;
  const { edited, settle, stop } = createSettling(() => {
    if (!box) return;
    const isLeft = isChosen && box.type === "radio";
    isChosen = false;
    if (!isLeft) box.checked = box.defaultChecked;
    else if (box.checked)
      for (const radio of document.getElementsByName(box.name) as NodeListOf<HTMLInputElement>)
        radio.checked = radio.defaultChecked;
  });
  return {
    show: (next: HTMLInputElement, checked: boolean) => {
      box = next;
      box.defaultChecked = checked;
      settle();
    },
    edited: () => {
      isChosen = true;
      edited();
    },
    stop,
  };
}

const canHoldFocus = (element: Element) =>
  element.isConnected && !element.matches(":disabled") && !element.closest("[inert]");

const idOf = (target: EventTarget | null) =>
  (target as Element | null)?.closest<HTMLElement>("[data-screen-id]")?.dataset["screenId"];

export interface ScreenFocusView {
  layer: HTMLElement;
  focused: string | undefined;
  held: boolean;
  onInput: (input: ScreenInput) => void;
  onRelease: () => void;
}

export function createScreenFocus() {
  let view: ScreenFocusView | undefined;
  let current: HTMLElement | undefined;
  let known: string | undefined;
  let answer: string | undefined;
  let wanted: string | undefined;
  let isDoubted = false;
  let wasHeld = false;
  const sent = new Set<string>();

  const isLost = () => {
    const active = document.activeElement;
    return (
      current !== undefined &&
      !canHoldFocus(current) &&
      (active === null || active === document.body || active === current)
    );
  };

  const move = ({ layer }: ScreenFocusView) => {
    const lost = isLost();
    if (!lost && !layer.contains(document.activeElement)) {
      wanted = undefined;
      return;
    }
    if (lost) wanted ??= known;
    if (wanted === undefined && !lost) return;
    const target =
      wanted === undefined
        ? null
        : layer.querySelector<HTMLElement>(`[data-screen-id="${CSS.escape(wanted)}"]`);
    if (target && canHoldFocus(target)) {
      wanted = undefined;
      target.focus({ preventScroll: true });
    } else if (lost) layer.focus({ preventScroll: true });
  };

  const follow = (id: string) => {
    sent.clear();
    known = id;
    wanted = id;
  };

  const { edited, settle, stop } = createSettling(() => {
    sent.clear();
    if (!isDoubted || answer === undefined) return;
    isDoubted = false;
    follow(answer);
    if (view?.held) move(view);
  });

  return {
    show: (next: ScreenFocusView) => {
      view = next;
      const { focused: id, held, layer, onRelease } = next;
      if (id !== answer) {
        answer = id;
        isDoubted = id !== undefined && id !== known && sent.has(id);
        if (isDoubted) settle();
        else if (id === known) sent.clear();
        else if (id !== undefined) follow(id);
      }
      if (held) move(next);
      else if (wasHeld && (isLost() || layer.contains(document.activeElement))) onRelease();
      wasHeld = held;
    },
    enter: (target: HTMLElement) => {
      current = target;
      const id = idOf(target);
      if (id === undefined || !view?.held) return;
      wanted = undefined;
      if (id === known) return;
      known = id;
      isDoubted = false;
      sent.add(id);
      edited();
      view.onInput({ type: "focus", id });
    },
    leave: (next: EventTarget | null) => {
      if (next instanceof Node && view?.layer.contains(next)) return;
      const last = current;
      queueMicrotask(() => {
        if (last !== current || !last || document.activeElement === last) return;
        if (canHoldFocus(last)) current = undefined;
      });
    },
    press: (event: KeyboardEvent) => {
      const id = idOf(event.target);
      if (!view?.held || id === undefined || isComposingKey(event)) return;
      const { key } = event;
      const isField = (event.target as Element).matches("input:not([type=checkbox], [type=radio])");
      if (key === "Escape" || (key === "Enter" && isField)) {
        event.preventDefault();
        if (!event.repeat) view.onInput({ type: "key", id, key });
      }
    },
    stop,
  };
}
