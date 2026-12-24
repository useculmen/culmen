import {
  createEffect,
  createMemo,
  createSignal,
  For,
  omit,
  onCleanup,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  commentLayerMessages,
  createCommentLayer,
  markTargets,
  shownThread,
  type ChangeDetails,
  type CommentLayerThread,
  type CommentTarget,
  type NewCommentThread,
} from "@culmen/core";
import { Avatar } from "../avatar/avatar.tsx";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

export type CommentLayerPickingReason = "item-press" | "escape-key";

export interface CommentLayerProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  threads: readonly CommentLayerThread[];
  children: JSX.Element;
  newThread?: NewCommentThread | null | undefined;
  current?: string | null;
  defaultCurrent?: string | null;
  onCurrentChange?: (current: string | null, details: ChangeDetails<"item-press">) => void;
  picking?: boolean | undefined;
  defaultPicking?: boolean;
  onPickingChange?: (picking: boolean, details: ChangeDetails<CommentLayerPickingReason>) => void;
  onPick?: (target: CommentTarget, details: ChangeDetails<"item-press">) => void;
}

export function CommentLayer(props: CommentLayerProps) {
  const { t } = useMessages(commentLayerMessages);
  const rest = omit(
    props,
    "threads",
    "children",
    "newThread",
    "current",
    "defaultCurrent",
    "onCurrentChange",
    "picking",
    "defaultPicking",
    "onPickingChange",
    "onPick",
    "class",
    "ref",
  );
  const [ownCurrent, setOwnCurrent] = createSignal<string | null>(
    untrack(() => props.defaultCurrent ?? null),
  );
  const [ownPicking, setOwnPicking] = createSignal(untrack(() => props.defaultPicking ?? false));
  const [targets, setTargets] = createSignal<readonly CommentTarget[]>([]);
  let root!: HTMLDivElement;
  let content!: HTMLDivElement;
  let overlay!: HTMLDivElement;

  const current = () => (props.current === undefined ? ownCurrent() : props.current);
  const shown = () => shownThread(props.threads, current(), props.newThread);
  const isPicking = createMemo(() => props.picking ?? ownPicking());
  const marks = createMemo(() => markTargets(targets(), props.threads, current(), props.newThread));

  const stopPicking = (reason: CommentLayerPickingReason, event: Event) => {
    const details = changeFrom(reason, event);
    props.onPickingChange?.(false, details);
    if (!details.canceled) setOwnPicking(false);
  };

  const layer = createCommentLayer({
    onTargets: setTargets,
    onEscape: (event) => stopPicking("escape-key", event),
  });

  const attach = (id: () => string) => {
    let detach: (() => void) | undefined;
    onCleanup(() => detach?.());
    return (element: HTMLElement) => {
      detach = layer.attach(untrack(id), element);
    };
  };

  onSettled(() => layer.start({ root, content, marks: overlay }));

  createEffect(isPicking, (now) => layer.follow(now));

  const show = (id: string, event: Event) => {
    const next = id === shown() ? null : id;
    const details = changeFrom("item-press", event);
    props.onCurrentChange?.(next, details);
    if (!details.canceled) setOwnCurrent(next);
  };

  const pick = (target: CommentTarget, event: Event) => {
    const details = changeFrom("item-press", event);
    props.onPick?.({ ...target }, details);
    if (!details.canceled) stopPicking("item-press", event);
  };

  return (
    <div
      {...rest}
      ref={[(element) => (root = element), props.ref]}
      class={["culmen-comment-layer", props.class]}
    >
      <div class="culmen-comment-layer__content" ref={content}>
        {props.children}
      </div>
      <div class="culmen-comment-layer__marks" ref={overlay}>
        <For each={marks()} keyed={({ target }) => target.id}>
          {(mark) => (
            <div
              class="culmen-comment-layer__mark"
              ref={attach(() => mark().target.id)}
              data-current={mark().isCurrent ? "" : undefined}
            >
              <For each={mark().threads} keyed={({ id }) => id}>
                {(thread) => {
                  const author = () => thread().comments[0]?.author ?? "";
                  return (
                    <button
                      class="culmen-comment-layer__pin"
                      type="button"
                      aria-pressed={thread().id === shown() ? "true" : "false"}
                      onClick={(event) => show(thread().id, event)}
                    >
                      <Avatar
                        size="sm"
                        aria-hidden="true"
                        name={author()}
                        src={thread().comments[0]?.avatar}
                      />
                      <VisuallyHidden>
                        {t(thread().unread ? "commentLayer.unread" : "commentLayer.thread", {
                          author: author(),
                          label: mark().target.label,
                        })}
                      </VisuallyHidden>
                      <Show when={thread().unread}>
                        <span class="culmen-comment-layer__unread" />
                      </Show>
                    </button>
                  );
                }}
              </For>
            </div>
          )}
        </For>
      </div>
      <Show when={isPicking()}>
        <div
          class="culmen-comment-layer__picks"
          role="toolbar"
          aria-label={t("commentLayer.pick")}
          onKeyDown={(event) => layer.move(event)}
        >
          <For each={targets()} keyed={({ id }) => id}>
            {(target) => (
              <button
                class="culmen-comment-layer__pick"
                type="button"
                ref={attach(() => target().id)}
                aria-label={t("commentLayer.commentOn", { label: target().label })}
                onFocus={(event) => layer.enter(event.currentTarget)}
                onClick={(event) => pick(target(), event)}
              >
                <span class="culmen-comment-layer__label">{target().label}</span>
              </button>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
