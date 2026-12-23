import {
  errorIcon,
  infoIcon,
  loadingIcon,
  successIcon,
  warningIcon,
  type IconDrawing,
} from "@culmen/icons";
import type { ChangeSource } from "./change.ts";

export const toastIcons = {
  default: infoIcon,
  success: successIcon,
  error: errorIcon,
  warning: warningIcon,
  info: infoIcon,
  loading: loadingIcon,
} as const satisfies Record<string, IconDrawing>;

interface TimedToast {
  id: string;
  type: string;
  action?: object | undefined;
  duration: number;
}

interface TimedQueue {
  toasts: () => readonly TimedToast[];
  subscribe: (listener: () => void) => unknown;
  update: (id: string, change: { duration: number }) => unknown;
}

export const untimed = Number.NaN;

export const timeToasts = <Queue extends TimedQueue>(queue: Queue, usual = 5000): Queue => {
  const defaulted = new Set<string>();
  queue.subscribe(() => {
    for (const { id, type, action, duration } of queue.toasts()) {
      const stays = type === "error" || action !== undefined;
      if (Number.isNaN(duration) || (stays && duration === usual && defaulted.has(id))) {
        if (stays) defaulted.delete(id);
        else defaulted.add(id);
        queue.update(id, { duration: stays ? Infinity : usual });
      }
    }
  });
  return queue;
};

interface UndoQueue {
  toasts: () => readonly { id: string; order: number; action?: object | undefined }[];
  dismiss: (id: string) => void;
}

interface UndoAction {
  onAction?: (event: Event | undefined, details: { source: ChangeSource }) => unknown;
  dismiss?: boolean;
}

const undoActions = new WeakMap<object, { running: boolean; undone: Set<number> }>();

export const undoAction = <A extends UndoAction>(action: A): A => {
  const state = { running: false, undone: new Set<number>() };
  let result: unknown;
  const once: A = {
    ...action,
    onAction: (event: Event | undefined, details: { source: ChangeSource }) => {
      if (state.running) return result;
      result = action.onAction?.(event, details);
      if (!(result instanceof Promise)) return result;
      state.running = true;
      result = result.finally(() => {
        state.running = false;
      });
      return result;
    },
  };
  undoActions.set(once, state);
  return once;
};

const untyped = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

const isTextField = (element: EventTarget | undefined) =>
  element instanceof HTMLElement &&
  (element.isContentEditable ||
    element instanceof HTMLTextAreaElement ||
    (element instanceof HTMLInputElement && !untyped.has(element.type)));

const isUndoKey = (event: KeyboardEvent) =>
  (/^[a-z]$/i.test(event.key) ? event.key.toLowerCase() === "z" : event.code === "KeyZ") &&
  !event.shiftKey &&
  !event.altKey &&
  (/Mac|iPhone|iPad|iPod/.test(navigator.platform)
    ? event.metaKey && !event.ctrlKey
    : event.ctrlKey && !event.metaKey);

const runUndo = (
  { order, action }: { order: number; action?: object | undefined },
  event: Event | undefined,
  details: { source: ChangeSource },
) => {
  const undo = action as UndoAction | undefined;
  const state = action && undoActions.get(action);
  if (!state || state.running) return undo?.onAction?.(event, details);
  if (state.undone.has(order)) return undefined;
  const result = undo?.onAction?.(event, details);
  if (result instanceof Promise) return result.then(() => void state.undone.add(order));
  state.undone.add(order);
  return result;
};

export const pressToastAction =
  (queue: () => UndoQueue, id: string) =>
  (event: Event | undefined, details: { source: ChangeSource }) => {
    const pressed = queue()
      .toasts()
      .find((toast) => toast.id === id);
    return pressed && runUndo(pressed, event, details);
  };

const queues = new Set<() => UndoQueue>();

const undoLatest = async (event: KeyboardEvent) => {
  if (event.defaultPrevented || event.repeat || !isUndoKey(event)) return;
  if (isTextField(event.composedPath()[0])) return;
  const [latest] = [...queues]
    .flatMap((read) => {
      const queue = read();
      return queue.toasts().map((toast) => ({ ...toast, queue }));
    })
    .filter(({ action, order }) => {
      const state = action && undoActions.get(action);
      return state && !state.running && !state.undone.has(order);
    })
    .toSorted((a, b) => b.order - a.order);
  if (!latest) return;
  event.preventDefault();
  const action = latest.action as UndoAction;
  try {
    await runUndo(latest, event, { source: "keyboard" });
    if (action.dismiss !== false) latest.queue.dismiss(latest.id);
  } catch (error) {
    reportError(error);
  }
};

const undoFromKey = (event: KeyboardEvent) => void undoLatest(event);

export const listenForUndo = (queue: () => UndoQueue) => {
  queues.add(queue);
  window.addEventListener("keydown", undoFromKey);
  return () => {
    queues.delete(queue);
    if (queues.size === 0) window.removeEventListener("keydown", undoFromKey);
  };
};
