import type { JSX } from "@solidjs/web";
import { isServer } from "@solidjs/web";
import {
  canUndo,
  speakUndo,
  undoDeadlineMessages,
  undoRefresh,
  undoText,
  undoTime,
  type ChangeDetails,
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
  label?: string;
  now?: (() => number) | undefined;
  onUndo?: (details: ChangeDetails<"undo-press">) => void;
  onExtend?: ((details: ChangeDetails<"extend-press">) => void) | undefined;
}

export function UndoDeadline(props: UndoDeadlineProps) {
  const { t, locale } = useMessages(undoDeadlineMessages);
  const merged = merge({ status: "idle" } as const, props);
  const rest = omit(
    merged,
    "status",
    "until",
    "detail",
    "label",
    "now",
    "onUndo",
    "onExtend",
    "class",
  );
  const lineId = createUniqueId();
  let root!: HTMLDivElement;
  let line!: HTMLParagraphElement;
  const now = () => (merged.now ?? Date.now)();
  const [clock, setClock] = createSignal(
    sharedConfig.hydrating || isServer ? undefined : untrack(now),
  );
  const moment = createMemo(() => ({ status: merged.status, until: merged.until, now: clock() }));
  const isOpen = () => canUndo(moment());

  onSettled(() => speakUndo(root, line));
  createEffect(
    () => ({ status: merged.status, until: merged.until, read: merged.now ?? Date.now }),
    ({ status, until, read }) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const wait = () => {
        const time = read();
        setClock(time);
        const refresh = undoRefresh({ status, until, now: time });
        if (refresh !== undefined) timer = setTimeout(wait, refresh);
      };
      wait();
      return () => clearTimeout(timer);
    },
  );

  const isPressable = () => {
    const time = now();
    setClock(time);
    return canUndo({ status: merged.status, until: merged.until, now: time });
  };

  return (
    <div
      {...rest}
      ref={[merged.ref, (element) => (root = element)]}
      class={["culmen-undo-deadline", merged.class]}
      role="group"
      data-status={merged.status}
      data-time={undoTime(moment())}
    >
      <Button
        class="culmen-undo-deadline__undo"
        variant="outline"
        size="sm"
        aria-describedby={lineId}
        aria-disabled={isOpen() ? undefined : "true"}
        onClick={(event) => {
          if (isPressable()) merged.onUndo?.(changeFrom("undo-press", event));
        }}
      >
        {merged.label ?? t("undoDeadline.undo")}
      </Button>
      <Show when={merged.onExtend}>
        <Button
          class="culmen-undo-deadline__extend"
          variant="ghost"
          size="sm"
          aria-disabled={isOpen() && merged.until !== undefined ? undefined : "true"}
          onClick={(event) => {
            if (isPressable() && merged.until !== undefined)
              merged.onExtend?.(changeFrom("extend-press", event));
          }}
        >
          {t("undoDeadline.extend")}
        </Button>
      </Show>
      <p class="culmen-undo-deadline__line" id={lineId} role="status" ref={line}>
        <span class="culmen-undo-deadline__time">{undoText(moment(), t, locale())}</span>
        <Show when={merged.detail}>
          {" · "}
          <span class="culmen-undo-deadline__detail">{merged.detail}</span>
        </Show>
      </p>
    </div>
  );
}
