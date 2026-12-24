import { createEffect, createMemo, For, Show } from "solid-js";
import {
  annotationsMessages,
  isDraftOpen,
  isDraftWaiting,
  type Annotation,
  type AnnotationDraft,
  type ChangeDetails,
} from "@culmen/core";
import { agentIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createNotice } from "../speaker.ts";
import { TextArea } from "../text-area/text-area.tsx";
import type { Drafts } from "./drafts.ts";

export type SettleReason = "resolve-press" | "reopen-press";

export type SettleHandler = (id: string, details: ChangeDetails<SettleReason>) => void;

interface ThreadsProps<About extends object> {
  items: readonly Annotation[];
  drafts: Drafts<About>;
  isDraftHere?: (about: About) => boolean;
  quoteOf: (about: About) => string | undefined;
  current?: string | null;
  onShow?: (id: string, event: MouseEvent) => void;
  onResolve?: SettleHandler | undefined;
  onReopen?: SettleHandler | undefined;
}

export function Threads<About extends object>(props: ThreadsProps<About>) {
  const { t } = useMessages(annotationsMessages);
  const elements = new Map<string, HTMLLIElement>();
  let root!: HTMLDivElement;
  let summary: HTMLElement | undefined;
  let fold: HTMLDetailsElement | undefined;
  let focused: { item: string } | { draft: number } | undefined;

  const open = createMemo(() => props.items.filter(({ resolved }) => !resolved));
  const resolved = createMemo(() => props.items.filter((item) => item.resolved));
  const here = createMemo(() =>
    props.drafts.drafts().filter(({ about }) => props.isDraftHere?.(about) ?? true),
  );

  const focusItem = (id: string) => {
    const element = elements.get(id);
    if (!element?.isConnected) return false;
    (element.closest("details:not([open])") ? summary : element)?.focus();
    return true;
  };

  createEffect(
    () => ({ items: props.items, order: open().map(({ id }) => id) }),
    (_, before) => {
      queueMicrotask(() => {
        if (!focused || document.activeElement !== document.body) return;
        if ("draft" in focused) {
          const { draft } = focused;
          const id = props.drafts.landed.get(draft);
          if (id !== undefined && focusItem(id)) focused = { item: id };
          return;
        }
        const { item } = focused;
        const failed = props.drafts
          .drafts()
          .find(({ key, hasFailed }) => hasFailed && props.drafts.landed.get(key) === item);
        if (failed) return props.drafts.focus(failed.key);
        if (focusItem(item)) return;
        const next = (before?.order ?? []).slice(before?.order.indexOf(item)).find(focusItem);
        if (next === undefined) root.focus();
      });
    },
  );

  createEffect(
    () => props.current != null && resolved().some(({ id }) => id === props.current),
    (isFolded) => {
      if (isFolded && fold) fold.open = true;
    },
  );

  const settle = (item: Annotation, event: Event) => {
    if (item.saving) return;
    if (item.resolved) props.onReopen?.(item.id, changeFrom("reopen-press", event));
    else props.onResolve?.(item.id, changeFrom("resolve-press", event));
  };

  const thread = (item: () => Annotation) => (
    <li
      class="culmen-annotations__item"
      ref={(element) => elements.set(item().id, element)}
      tabindex="-1"
      data-current={props.current === item().id ? "" : undefined}
      onFocusIn={() => {
        focused = { item: item().id };
      }}
    >
      <div class="culmen-annotations__meta">
        <span class="culmen-annotations__author">{item().author}</span>
        <Show when={item().agent}>
          <span class="culmen-annotations__agent">
            <Icon class="culmen-annotations__agent-icon" icon={agentIcon} size="sm" decorative />
            {t("annotations.agent")}
          </span>
        </Show>
        <Show when={item().time}>
          <span class="culmen-annotations__time">{item().time}</span>
        </Show>
        <Show when={item().saving}>
          <span class="culmen-annotations__saving">{t("annotations.saving")}</span>
        </Show>
      </div>
      <Show
        when={props.onShow && item().start !== undefined}
        fallback={
          <Show when={item().quote}>
            <p class="culmen-annotations__quote">{item().quote}</p>
          </Show>
        }
      >
        <button
          class="culmen-annotations__quote"
          type="button"
          aria-current={props.current === item().id ? "true" : undefined}
          aria-label={
            item().quote ? t("annotations.showQuote", { quote: item().quote! }) : undefined
          }
          onClick={(event) => props.onShow?.(item().id, event)}
        >
          {item().quote ?? t("annotations.showPassage")}
        </button>
      </Show>
      <Show when={item().outdated}>
        <p class="culmen-annotations__outdated">{t("annotations.outdated")}</p>
      </Show>
      <p class="culmen-annotations__body">{item().body}</p>
      <Show when={item().resolved ? props.onReopen : props.onResolve}>
        <Button
          class="culmen-annotations__settle"
          variant="outline"
          size="sm"
          aria-disabled={item().saving ? "true" : undefined}
          aria-label={t(
            item().resolved ? "annotations.reopenComment" : "annotations.resolveComment",
            { author: item().author },
          )}
          onClick={(event) => settle(item(), event)}
        >
          {t(item().resolved ? "annotations.reopen" : "annotations.resolve")}
        </Button>
      </Show>
    </li>
  );

  const composer = (draft: () => AnnotationDraft<About>) => (
    <form
      class="culmen-annotations__composer"
      ref={(form) => props.drafts.forms.set(draft().key, form)}
      onFocusIn={() => (focused = { draft: draft().key })}
      onSubmit={(event) => {
        event.preventDefault();
        props.drafts.send(draft().key, event);
      }}
    >
      <Show when={props.quoteOf(draft().about)}>
        {(quote) => <p class="culmen-annotations__quote">{quote()}</p>}
      </Show>
      <TextArea
        label={t("annotations.write")}
        size="sm"
        rows="2"
        submitShortcut="mod+enter"
        value={draft().body}
        onValueChange={(body) => props.drafts.write(draft().key, body)}
      />
      <Show when={draft().hasFailed}>
        <p class="culmen-annotations__problem" role="status" ref={createNotice()}>
          {t("annotations.failed")}
        </p>
      </Show>
      <div class="culmen-annotations__actions">
        <Button
          class="culmen-annotations__add"
          type="submit"
          size="sm"
          aria-disabled={isDraftWaiting(draft()) ? "true" : undefined}
        >
          {t("annotations.add")}
        </Button>
        <Button
          class="culmen-annotations__discard"
          variant="ghost"
          size="sm"
          onClick={() => {
            focused = undefined;
            props.drafts.discard(draft().key);
            if (document.activeElement === document.body) root.focus();
          }}
        >
          {t("annotations.discard")}
        </Button>
        <Show when={isDraftWaiting(draft())}>
          <span class="culmen-annotations__saving">{t("annotations.saving")}</span>
        </Show>
      </div>
    </form>
  );

  return (
    <div
      class="culmen-annotations__threads"
      ref={root}
      tabindex="-1"
      onFocusOut={({ target }) => {
        queueMicrotask(() => {
          if (target.isConnected && !root.contains(document.activeElement)) focused = undefined;
        });
      }}
    >
      <For each={here().filter(isDraftOpen)} keyed={({ key }) => key}>
        {composer}
      </For>
      <Show when={open().length > 0}>
        <ol class="culmen-annotations__list">
          <For each={open()} keyed={({ id }) => id}>
            {thread}
          </For>
        </ol>
      </Show>
      <Show when={resolved().length > 0}>
        <details class="culmen-annotations__resolved" ref={fold}>
          <summary class="culmen-annotations__count" ref={summary}>
            {t("annotations.resolved", { count: resolved().length })}
          </summary>
          <ol class="culmen-annotations__list">
            <For each={resolved()} keyed={({ id }) => id}>
              {thread}
            </For>
          </ol>
        </details>
      </Show>
    </div>
  );
}
