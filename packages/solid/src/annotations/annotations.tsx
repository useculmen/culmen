import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  omit,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  annotationsMessages,
  passageAt,
  passageBlocks,
  passageBoxes,
  passageFinder,
  passageIn,
  passageOf,
  passageRanges,
  placeByPassage,
  scrollToPassage,
  selectPassage,
  type Annotation,
  type ChangeDetails,
  type NewAnnotation,
  type Passage,
  type PassageBox,
} from "@culmen/core";
import { commentIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { createDrafts, type AddHandler } from "./drafts.ts";
import { Threads, type SettleHandler } from "./threads.tsx";

export type AnnotationsCurrentReason = "item-press" | "passage-press";

export interface AnnotationsProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  items: readonly Annotation[];
  children: JSX.Element;
  current?: string | null;
  defaultCurrent?: string | null;
  onCurrentChange?: (
    current: string | null,
    details: ChangeDetails<AnnotationsCurrentReason>,
  ) => void;
  onAdd?: AddHandler<NewAnnotation>;
  onResolve?: SettleHandler;
  onReopen?: SettleHandler;
}

interface Mark {
  id: string | undefined;
  boxes: readonly PassageBox[];
}

const handleGap = 48;
const mouseGap = 8;
const interactive = "a, button, input, select, textarea, summary, label, [contenteditable]";

const isSamePassage = (target: Partial<Passage>, about: Partial<Passage>) =>
  target.start === about.start && target.end === about.end;

const viewEdges = () => {
  const view = window.visualViewport;
  const left = view?.offsetLeft ?? 0;
  const top = view?.offsetTop ?? 0;
  return {
    left,
    top,
    right: left + (view?.width ?? innerWidth),
    bottom: top + (view?.height ?? innerHeight),
  };
};

export function Annotations(props: AnnotationsProps) {
  const { t } = useMessages(annotationsMessages);
  const rest = omit(
    props,
    "items",
    "children",
    "current",
    "defaultCurrent",
    "onCurrentChange",
    "onAdd",
    "onResolve",
    "onReopen",
    "class",
  );
  const hintId = createUniqueId();
  const [own, setOwn] = createSignal<string | null>(untrack(() => props.defaultCurrent ?? null));
  const [text, setText] = createSignal<string>();
  const [marks, setMarks] = createSignal<readonly Mark[]>([]);
  const [picked, setPicked] = createSignal<Passage | null>(null);
  let stage!: HTMLDivElement;
  let content!: HTMLDivElement;
  let panel!: HTMLElement;
  let header: HTMLDivElement | undefined;
  let control: HTMLDivElement | undefined;
  let isHeld = false;
  let isPressing = false;

  const current = () => (props.current === undefined ? own() : props.current);
  const drafts = createDrafts(
    () => props.items,
    () => props.onAdd,
    isSamePassage,
  );

  const found = createMemo(() => {
    const shown = text();
    if (shown === undefined) return new Map<string, Passage | null>();
    const find = passageFinder(shown);
    return new Map(
      props.items.flatMap((item) => {
        const passage = passageIn(item);
        return passage ? [[item.id, find(passage)] as const] : [];
      }),
    );
  });

  const items = createMemo(() =>
    props.items.map((item) =>
      found().get(item.id) === null && !item.outdated ? { ...item, outdated: true } : item,
    ),
  );

  const marked = createMemo(() => {
    const shown = text();
    if (shown === undefined) return [];
    const find = passageFinder(shown);
    return [
      ...props.items
        .filter((item) => !item.resolved || item.id === current())
        .map((item) => ({ id: item.id as string | undefined, passage: found().get(item.id) })),
      ...drafts.drafts().map(({ about }) => {
        const passage = passageIn(about);
        return { id: undefined, passage: passage && find(passage) };
      }),
    ].flatMap(({ id, passage }) => (passage ? [{ id, passage }] : []));
  });

  const placeControl = (passage: Passage | null) => {
    if (!control || !passage) return;
    const rects = passageRanges(content, passage).flatMap((range) => [...range.getClientRects()]);
    const { width, height } = control.getBoundingClientRect();
    const place =
      rects.length > 0 &&
      placeByPassage({
        first: rects[0]!,
        last: rects.at(-1)!,
        view: viewEdges(),
        width,
        height,
        gap: matchMedia("(any-pointer: coarse)").matches ? handleGap : mouseGap,
      });
    const origin = stage.getBoundingClientRect();
    control.style.visibility = place ? "visible" : "hidden";
    if (!place) return;
    control.style.left = `${place.x - origin.left}px`;
    control.style.top = `${place.y - origin.top}px`;
  };

  const measure = () => {
    setMarks(
      marked().map(({ id, passage }) => ({ id, boxes: passageBoxes(content, passage, stage) })),
    );
    placeControl(picked());
  };

  let frame = 0;
  const measureSoon = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  };

  createEffect(marked, () => {
    if (untrack(text) !== undefined) measureSoon();
  });

  createEffect(picked, placeControl);

  const selected = () => {
    const selection = getSelection();
    return selection && selection.rangeCount > 0 && !selection.isCollapsed
      ? passageOf(content, selection.getRangeAt(0))
      : null;
  };

  const pick = () => {
    if (!isHeld && !isPressing && props.onAdd) setPicked(selected());
  };

  onSettled(() => {
    const read = () => setText(content.textContent);
    read();
    const changes = new MutationObserver(() => {
      read();
      measureSoon();
    });
    changes.observe(content, { characterData: true, childList: true, subtree: true });
    const sizes = new ResizeObserver(measureSoon);
    sizes.observe(content);
    const listening = new AbortController();
    const { signal } = listening;
    document.addEventListener("selectionchange", pick, { signal });
    document.addEventListener("scroll", measureSoon, { signal, capture: true, passive: true });
    window.addEventListener("resize", measureSoon, { signal });
    document.fonts.addEventListener("loadingdone", measureSoon, { signal });
    document.addEventListener(
      "pointerdown",
      (event) => {
        isHeld = [header, control].some((part) => part?.contains(event.target as Node));
        isPressing = !isHeld && event.pointerType === "mouse";
      },
      { signal, capture: true },
    );
    for (const type of ["pointerup", "pointercancel"])
      document.addEventListener(
        type,
        () => {
          if (!isPressing) return;
          isPressing = false;
          pick();
        },
        { signal },
      );
    return () => {
      listening.abort();
      changes.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(frame);
    };
  });

  const comment = (passage: Passage | null, opener: HTMLElement | null) => {
    isHeld = false;
    setPicked(null);
    getSelection()?.removeAllRanges();
    drafts.open(passage ?? {}, opener);
  };

  const commentOnPicked = () => comment(picked(), header!.querySelector("button"));

  const show = (next: string, reason: AnnotationsCurrentReason, event: Event) => {
    if (next !== current()) {
      const details = changeFrom(reason, event);
      props.onCurrentChange?.(next, details);
      if (details.canceled) return;
      setOwn(next);
    }
    const passage = found().get(next);
    if (reason === "item-press" && passage) scrollToPassage(content, passage);
    if (reason === "passage-press")
      queueMicrotask(() =>
        panel.querySelector("[data-current]")?.scrollIntoView({ block: "nearest" }),
      );
  };

  const showPassageAt = (event: MouseEvent) => {
    if (event.defaultPrevented || getSelection()?.isCollapsed === false) return;
    if (event.target instanceof Element && event.target.closest(interactive)) return;
    const { left, top } = stage.getBoundingClientRect();
    const mark = passageAt(
      marks().filter((other) => other.id !== undefined),
      { x: event.clientX - left, y: event.clientY - top },
    );
    if (mark) show(mark.id!, "passage-press", event);
  };

  const selectByKey = (event: KeyboardEvent) => {
    if (event.target !== content || !props.onAdd) return;
    const passage = selected();
    if (passage && event.key === "Escape") {
      event.preventDefault();
      getSelection()?.removeAllRanges();
      return;
    }
    if (passage && event.key === "Enter") {
      event.preventDefault();
      comment(passage, content);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    const starts = !passage && event.shiftKey && event.key.startsWith("Arrow");
    if (!starts && !(passage && step !== 0 && !event.shiftKey)) return;
    event.preventDefault();
    const blocks = passageBlocks(content);
    const at = passage
      ? blocks.findLastIndex(({ start }) => start <= passage.start) + step
      : blocks.findIndex((block) =>
          passageRanges(content, block).some((range) => range.getBoundingClientRect().bottom > 0),
        );
    const next = blocks[at];
    if (!next) return;
    selectPassage(content, next);
    scrollToPassage(content, next);
  };

  return (
    <div {...rest} class={["culmen-annotations", props.class]}>
      <div class="culmen-annotations__layout">
        <div class="culmen-annotations__stage" ref={stage}>
          <div
            class="culmen-annotations__content"
            ref={content}
            role="group"
            aria-label={t("annotations.content")}
            aria-describedby={props.onAdd ? hintId : undefined}
            tabindex={props.onAdd ? "0" : undefined}
            onClick={showPassageAt}
            onKeyDown={selectByKey}
          >
            {props.children}
          </div>
          <div class="culmen-annotations__marks" aria-hidden="true">
            <For
              each={marks().flatMap(({ id, boxes }) => boxes.map((box) => ({ id, box })))}
              keyed={false}
            >
              {(mark) => (
                <span
                  class="culmen-annotations__mark"
                  data-current={mark().id === undefined || mark().id === current() ? "" : undefined}
                  style={{
                    left: `${mark().box.x}px`,
                    top: `${mark().box.y}px`,
                    width: `${mark().box.width}px`,
                    height: `${mark().box.height}px`,
                  }}
                />
              )}
            </For>
          </div>
          <Show when={props.onAdd}>
            <p class="culmen-annotations__hint" id={hintId}>
              {t("annotations.hint")}
            </p>
            <Show when={picked()}>
              <div class="culmen-annotations__control" ref={control}>
                <Button
                  size="sm"
                  startIcon={commentIcon}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={commentOnPicked}
                >
                  {t("annotations.comment")}
                </Button>
              </div>
            </Show>
          </Show>
        </div>
        <section class="culmen-annotations__panel" ref={panel} aria-label={t("annotations.label")}>
          <div class="culmen-annotations__header" ref={header}>
            <p class="culmen-annotations__title">{t("annotations.label")}</p>
            <Show when={props.onAdd}>
              <Button
                variant="outline"
                size="sm"
                onMouseDown={(event) => event.preventDefault()}
                onClick={commentOnPicked}
              >
                {t(picked() ? "annotations.commentOnSelection" : "annotations.commentOnAll")}
              </Button>
            </Show>
          </div>
          <Show when={props.items.length === 0 && drafts.drafts().length === 0}>
            <p class="culmen-annotations__empty">{t("annotations.empty")}</p>
          </Show>
          <Threads
            items={items()}
            drafts={drafts}
            quoteOf={({ quote }) => quote}
            current={current()}
            onShow={(next, event) => show(next, "item-press", event)}
            onResolve={props.onResolve}
            onReopen={props.onReopen}
          />
        </section>
      </div>
    </div>
  );
}
