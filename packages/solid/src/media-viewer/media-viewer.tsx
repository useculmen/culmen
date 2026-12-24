import { createEffect, createMemo, createSignal, flush, omit, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  mediaViewerMessages,
  swipeStep,
  takesText,
  type ChangeDetails,
  type MediaItem,
} from "@culmen/core";
import { chevronLeftIcon, chevronRightIcon, zoomInIcon, zoomOutIcon } from "@culmen/icons";
import { callHandler, changeFrom } from "../change.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

export interface MediaViewerProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "role" | "children"
> {
  "aria-label": string;
  items: readonly MediaItem[];
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((id: string, details: ChangeDetails) => void) | undefined;
  actions?: ((item: () => MediaItem) => JSX.Element) | undefined;
}

const nameOf = (shown: MediaItem) => shown.name ?? shown.alt;

function Picture(props: {
  item: MediaItem;
  onFail: () => void;
  onZoom: (event: MouseEvent) => void;
}) {
  let image!: HTMLImageElement;
  onSettled(() => {
    if (image.complete && image.naturalWidth === 0) props.onFail();
  });
  return (
    <img
      ref={image}
      class="culmen-media-viewer__media"
      src={props.item.src}
      alt={props.item.alt}
      onError={() => props.onFail()}
      onDblClick={(event) => props.onZoom(event)}
    />
  );
}

function Video(props: { item: MediaItem; onFail: () => void }) {
  return (
    <video
      class="culmen-media-viewer__media"
      src={props.item.src}
      poster={props.item.poster}
      aria-label={props.item.alt}
      controls
      playsinline
      preload="metadata"
      onError={() => props.onFail()}
    >
      <Show when={props.item.captions}>
        <track kind="captions" src={props.item.captions} default />
      </Show>
    </video>
  );
}

export function MediaViewer(props: MediaViewerProps) {
  const { t } = useMessages(mediaViewerMessages);
  const rest = omit(
    props,
    "items",
    "value",
    "defaultValue",
    "onValueChange",
    "actions",
    "class",
    "onKeyDown",
  );
  const [own, setOwn] = createSignal<string>();
  const [zoomed, setZoomed] = createSignal<string>();
  const [failed, setFailed] = createSignal<readonly string[]>([]);
  let stage!: HTMLDivElement;
  let touch: { x: number; y: number } | undefined;

  const index = createMemo(() => {
    const id = props.value ?? own() ?? props.defaultValue;
    return Math.max(
      0,
      props.items.findIndex((item) => item.id === id),
    );
  });
  const item = createMemo(() => props.items[index()]);
  const src = createMemo(() => item()?.src);
  const isVideo = () => item()?.type === "video";
  const broken = () => failed().includes(src() ?? "");
  const zoom = () => !isVideo() && !broken() && zoomed() !== undefined && zoomed() === src();

  const show = (next: number, details: ChangeDetails) => {
    const target = props.items[next];
    if (!target || next === index()) return;
    props.onValueChange?.(target.id, details);
    if (!details.canceled) setOwn(target.id);
  };
  const press = (step: 1 | -1, event: MouseEvent & { currentTarget: HTMLElement }) => {
    const { currentTarget: button } = event;
    const other = step === 1 ? "previous" : "next";
    show(index() + step, changeFrom("item-press", event));
    flush();
    if (button.matches(":disabled"))
      button.parentElement!.querySelector<HTMLElement>(`.culmen-media-viewer__${other}`)?.focus();
  };
  const toggleZoom = () => setZoomed((current) => (current === src() ? undefined : src()));
  const fail = () => setFailed((all) => [...all, src()!]);

  createEffect(
    () => [props.items[index() - 1], props.items[index() + 1]],
    (beside) => {
      for (const near of beside) if (near && near.type !== "video") new Image().src = near.src;
    },
  );
  createEffect(zoom, (large) => {
    if (large)
      stage.scrollTo({
        left: (stage.scrollWidth - stage.clientWidth) / 2,
        top: (stage.scrollHeight - stage.clientHeight) / 2,
      });
  });

  return (
    <div
      {...rest}
      class={["culmen-media-viewer", props.class]}
      role="group"
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
        if (zoom() || event.target instanceof HTMLVideoElement || takesText(event.target)) return;
        const mirrored = getComputedStyle(event.currentTarget).direction === "rtl";
        const next = {
          ArrowRight: index() + (mirrored ? -1 : 1),
          ArrowLeft: index() + (mirrored ? 1 : -1),
          Home: 0,
          End: props.items.length - 1,
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        show(next, changeFrom("item-press", event));
      }}
    >
      <div class="culmen-media-viewer__bar">
        <p
          class="culmen-media-viewer__caption"
          role="status"
          ref={createSpeaker(() => ({ level: "quiet", lasting: true }))}
        >
          <Show when={item()}>
            {(shown) => <span class="culmen-media-viewer__name">{nameOf(shown())}</span>}
          </Show>
          <Show when={props.items.length > 1}>
            <span class="culmen-media-viewer__position">
              {t("mediaViewer.position", { at: index() + 1, count: props.items.length })}
            </span>
          </Show>
        </p>
        <div class="culmen-media-viewer__actions">
          <Show when={item()}>{(shown) => props.actions?.(shown)}</Show>
          <Show when={!isVideo()}>
            <IconButton
              icon={zoom() ? zoomOutIcon : zoomInIcon}
              aria-label={t(zoom() ? "mediaViewer.zoomOut" : "mediaViewer.zoomIn")}
              aria-pressed={zoom() ? "true" : "false"}
              disabled={!item() || broken()}
              onClick={toggleZoom}
            />
          </Show>
        </div>
      </div>
      <div
        ref={stage}
        class="culmen-media-viewer__stage"
        data-zoomed={zoom() ? "" : undefined}
        role={zoom() ? "region" : undefined}
        aria-label={zoom() ? t("mediaViewer.stage", { name: nameOf(item()!) }) : undefined}
        tabindex={zoom() ? "0" : undefined}
        onPointerDown={(event) => {
          touch =
            event.pointerType === "touch" &&
            event.isPrimary &&
            !zoom() &&
            !(event.target instanceof HTMLVideoElement)
              ? { x: event.clientX, y: event.clientY }
              : undefined;
        }}
        onPointerCancel={() => {
          touch = undefined;
        }}
        onPointerUp={(event) => {
          if (!touch) return;
          const step = swipeStep(event.clientX - touch.x, event.clientY - touch.y);
          touch = undefined;
          const mirrored = getComputedStyle(event.currentTarget).direction === "rtl";
          if (step !== 0) show(index() + (mirrored ? -step : step), changeFrom("swipe", event));
        }}
      >
        <Show when={src()} keyed>
          <Show
            when={!broken()}
            fallback={
              <p class="culmen-media-viewer__error">
                {t("mediaViewer.failed", { name: nameOf(item()!) })}
              </p>
            }
          >
            <Show
              when={isVideo()}
              fallback={<Picture item={item()!} onFail={fail} onZoom={toggleZoom} />}
            >
              <Video item={item()!} onFail={fail} />
            </Show>
          </Show>
        </Show>
      </div>
      <Show when={props.items.length > 1}>
        <IconButton
          class="culmen-media-viewer__previous"
          variant="outline"
          icon={chevronLeftIcon}
          tooltip={false}
          aria-label={t("mediaViewer.previous")}
          disabled={index() === 0}
          onClick={(event) => press(-1, event)}
        />
        <IconButton
          class="culmen-media-viewer__next"
          variant="outline"
          icon={chevronRightIcon}
          tooltip={false}
          aria-label={t("mediaViewer.next")}
          disabled={index() === props.items.length - 1}
          onClick={(event) => press(1, event)}
        />
      </Show>
    </div>
  );
}
