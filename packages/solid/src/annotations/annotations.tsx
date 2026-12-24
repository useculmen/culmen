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
  markedPassages,
  passageBoxes,
  placeAnnotations,
  placePassageControl,
  pressedPassage,
  scrollToPassage,
  selectedPassage,
  selectPassageByKey,
  watchPassages,
  type Annotation,
  type ChangeDetails,
  type NewAnnotation,
  type Passage,
  type PassageBox,
  type PassageWatch,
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

const isSamePassage = (target: Partial<Passage>, about: Partial<Passage>) =>
  target.start === about.start && target.end === about.end;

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
  let watch: PassageWatch | undefined;

  const current = () => (props.current === undefined ? own() : props.current);
  const drafts = createDrafts(
    () => props.items,
    () => props.onAdd,
    isSamePassage,
  );

  const placed = createMemo(() => placeAnnotations(props.items, text()));
  const marked = createMemo(() =>
    markedPassages(text(), props.items, placed().found, current(), drafts.all()),
  );

  const placeControl = (passage: Passage | null) => {
    if (control && passage) placePassageControl(control, content, stage, passage);
  };

  const measure = () => {
    setMarks(
      marked().map(({ id, passage }) => ({ id, boxes: passageBoxes(content, passage, stage) })),
    );
    placeControl(picked());
  };

  createEffect(marked, () => {
    if (untrack(text) !== undefined) watch?.measureSoon();
  });

  createEffect(picked, placeControl);

  onSettled(() => {
    const read = () => setText(content.textContent);
    watch = watchPassages(content, {
      isControl: (target) => [header, control].some((part) => part?.contains(target)),
      onText: read,
      onMeasure: measure,
      onSelection: () => {
        if (props.onAdd) setPicked(selectedPassage(content));
      },
    });
    read();
    return watch.stop;
  });

  const comment = (passage: Passage | null, opener: HTMLElement | null) => {
    watch?.release();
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
    const passage = placed().found.get(next);
    if (reason === "item-press" && passage) scrollToPassage(content, passage);
    if (reason === "passage-press")
      queueMicrotask(() =>
        panel.querySelector("[data-current]")?.scrollIntoView({ block: "nearest" }),
      );
  };

  const showPassageAt = (event: MouseEvent) => {
    const mark = pressedPassage(
      event,
      stage,
      marks().filter((other) => other.id !== undefined),
    );
    if (mark) show(mark.id!, "passage-press", event);
  };

  const selectByKey = (event: KeyboardEvent) => {
    if (props.onAdd) selectPassageByKey(content, event, (passage) => comment(passage, content));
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
          <Show when={props.items.length === 0 && drafts.all().length === 0}>
            <p class="culmen-annotations__empty">{t("annotations.empty")}</p>
          </Show>
          <Threads
            items={placed().items}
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
