import type { JSX } from "@solidjs/web";
import { isServer } from "@solidjs/web";
import {
  canUndo,
  keepEqual,
  speakUndo,
  undoDeadlineMessages,
  undoItem,
  undoRefresh,
  undoSum,
  undoText,
  undoTime,
  type ChangeDetails,
  type UndoItem,
  type UndoState,
} from "@culmen/core";
import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  merge,
  omit,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import { sharedConfig } from "solid-js/internal";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";

export interface UndoDeadlineProps
  extends UndoState, Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  items?: readonly UndoItem[];
  label?: string;
  now?: (() => number) | undefined;
  onUndo?: (ids: readonly string[], details: ChangeDetails<"undo-press">) => void;
  onExtend?: ((ids: readonly string[], details: ChangeDetails<"extend-press">) => void) | undefined;
}

export function UndoDeadline(props: UndoDeadlineProps) {
  const { t, locale } = useMessages(undoDeadlineMessages);
  const merged = merge({ status: "idle" } as const, props);
  const rest = omit(
    merged,
    "items",
    "status",
    "until",
    "description",
    "label",
    "now",
    "onUndo",
    "onExtend",
    "class",
  );
  const id = createUniqueId();
  let root!: HTMLDivElement;
  let line!: HTMLParagraphElement;
  const now = () => (merged.now ?? Date.now)();
  const [clock, setClock] = createSignal(
    sharedConfig.hydrating || isServer ? undefined : untrack(now),
  );
  const items = createMemo<readonly UndoItem[]>((last) =>
    keepEqual(last, merged.items ?? undoItem(merged.status, merged.until)),
  );
  const moment = createMemo(() => undoSum(items(), clock()));
  const isOpen = () => canUndo(moment());

  onSettled(() => speakUndo(root, line));
  createEffect(
    () => ({ all: items(), read: merged.now ?? Date.now }),
    ({ all, read }) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const wait = () => {
        const time = read();
        setClock(time);
        const refresh = undoRefresh(undoSum(all, time));
        if (refresh !== undefined) timer = setTimeout(wait, refresh);
      };
      wait();
      return () => clearTimeout(timer);
    },
  );

  const pressed = () => {
    const time = now();
    setClock(time);
    return undoSum(items(), time);
  };

  return (
    <div
      {...rest}
      ref={[merged.ref, (element) => (root = element)]}
      class={["culmen-undo-deadline", merged.class]}
      role="group"
      data-status={moment().status}
      data-time={undoTime(moment())}
      data-open={merged.items && String(moment().ids.length)}
    >
      <Button
        class="culmen-undo-deadline__undo"
        variant="outline"
        size="sm"
        aria-describedby={`${id}-deadline${merged.description ? ` ${id}-description` : ""}`}
        aria-disabled={isOpen() ? undefined : "true"}
        onClick={(event) => {
          const sum = pressed();
          if (canUndo(sum))
            merged.onUndo?.(merged.items ? sum.ids : [], changeFrom("undo-press", event));
        }}
      >
        {merged.label ?? t("undoDeadline.undo")}
      </Button>
      <Show when={merged.onExtend}>
        <Button
          class="culmen-undo-deadline__extend"
          variant="ghost"
          size="sm"
          aria-disabled={isOpen() && moment().until !== undefined ? undefined : "true"}
          onClick={(event) => {
            const sum = pressed();
            if (canUndo(sum) && sum.until !== undefined)
              merged.onExtend?.(merged.items ? sum.ids : [], changeFrom("extend-press", event));
          }}
        >
          {t("undoDeadline.extend")}
        </Button>
      </Show>
      <p class="culmen-undo-deadline__line" role="status" ref={line}>
        <span class="culmen-undo-deadline__time">{undoText(moment(), t, locale())}</span>
        <Show when={merged.description}>
          {" · "}
          <span class="culmen-undo-deadline__description" id={`${id}-description`}>
            {merged.description}
          </span>
        </Show>
      </p>
      <span class="culmen-undo-deadline__deadline" id={`${id}-deadline`} hidden>
        {undoText(moment(), t, locale(), true)}
      </span>
    </div>
  );
}
