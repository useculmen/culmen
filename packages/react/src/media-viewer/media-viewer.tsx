"use client";

import {
  centerScroll,
  mediaKeyTarget,
  mediaName,
  mediaViewerMessages,
  preloadBeside,
  swipeTarget,
  takesText,
  type ChangeDetails,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { chevronLeftIcon, chevronRightIcon, zoomInIcon, zoomOutIcon } from "@culmen/icons";
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { flushSync } from "react-dom";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useSpeaker } from "../speak.ts";
import type { MediaViewerProps } from "./types.ts";

interface PictureProps {
  src: string;
  alt: string;
  onFail: (src: string) => void;
  onZoom: (src: string) => void;
}

const Picture = memo(function Picture({ src, alt, onFail, onZoom }: PictureProps) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (image.current!.complete && image.current!.naturalWidth === 0) onFail(src);
  }, [src, onFail]);
  return (
    <img
      ref={image}
      className="culmen-media-viewer__media"
      src={src}
      alt={alt}
      onError={() => onFail(src)}
      onDoubleClick={() => onZoom(src)}
    />
  );
});

interface VideoProps {
  src: string;
  alt: string;
  poster: string | undefined;
  captions: string | undefined;
  onFail: (src: string) => void;
}

const Video = memo(function Video({ src, alt, poster, captions, onFail }: VideoProps) {
  const video = useRef<HTMLVideoElement>(null);
  useLayoutEffect(() => {
    const player = video.current!;
    return () => player.pause();
  }, []);
  useEffect(() => {
    if (video.current!.error) onFail(src);
  }, [src, onFail]);
  return (
    <video
      ref={video}
      className="culmen-media-viewer__media"
      src={src}
      poster={poster}
      aria-label={alt}
      controls
      playsInline
      preload="metadata"
      onError={() => onFail(src)}
    >
      {captions && <track kind="captions" src={captions} default />}
    </video>
  );
});

export function MediaViewer({
  items,
  value,
  defaultValue,
  onValueChange,
  actions,
  className,
  onKeyDown,
  ...rest
}: MediaViewerProps) {
  const { t } = useMessages(mediaViewerMessages);
  const [own, setOwn] = useState<string>();
  const [zoomed, setZoomed] = useState<string>();
  const [failed, setFailed] = useState<readonly string[]>([]);
  const caption = useSpeaker<HTMLParagraphElement>(() => ({ level: "quiet", lasting: true }));
  const stage = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number }>(undefined);

  const id = value ?? own ?? defaultValue;
  const index = Math.max(
    0,
    items.findIndex((item) => item.id === id),
  );
  const item = items[index];
  const src = item?.src;
  const isVideo = item?.type === "video";
  const broken = failed.includes(src ?? "");
  const zoom = !isVideo && !broken && zoomed !== undefined && zoomed === src;

  const show = (next: number, details: ChangeDetails) => {
    const target = items[next];
    if (!target || next === index) return;
    onValueChange?.(target.id, details);
    if (!details.canceled) setOwn(target.id);
  };
  const press = (step: 1 | -1, event: MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const other = step === 1 ? "previous" : "next";
    flushSync(() => show(index + step, changeFrom("item-press", event.nativeEvent)));
    if (button.matches(":disabled"))
      button.parentElement!.querySelector<HTMLElement>(`.culmen-media-viewer__${other}`)?.focus();
  };
  const toggleZoom = useCallback(
    (of: string) => setZoomed((current) => (current === of ? undefined : of)),
    [],
  );
  const fail = useCallback(
    (of: string) => setFailed((all) => (all.includes(of) ? all : [...all, of])),
    [],
  );

  useEffect(() => preloadBeside(items, index), [items, index]);
  useLayoutEffect(() => {
    if (zoom) centerScroll(stage.current!);
  }, [zoom]);

  return (
    <div
      {...rest}
      className={classes("culmen-media-viewer", className)}
      role="group"
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
        const { target } = event;
        if (!event.currentTarget.contains(target as Node)) return;
        if (zoom || target instanceof HTMLVideoElement || takesText(target)) return;
        const at = { at: index, count: items.length };
        const next = mediaKeyTarget(event.key, at, event.currentTarget);
        if (next === undefined) return;
        event.preventDefault();
        show(next, changeFrom("item-press", event.nativeEvent));
      }}
    >
      <div className="culmen-media-viewer__bar">
        <p className="culmen-media-viewer__caption" role="status" ref={caption}>
          {item && <span className="culmen-media-viewer__name">{mediaName(item)}</span>}
          {items.length > 1 && (
            <span className="culmen-media-viewer__position">
              {t("mediaViewer.position", { at: index + 1, count: items.length })}
            </span>
          )}
        </p>
        <div className="culmen-media-viewer__actions">
          {item && actions?.(item)}
          {!isVideo && (
            <IconButton
              icon={zoom ? zoomOutIcon : zoomInIcon}
              aria-label={t(zoom ? "mediaViewer.zoomOut" : "mediaViewer.zoomIn")}
              aria-pressed={zoom ? "true" : "false"}
              disabled={!item || broken}
              onClick={() => toggleZoom(src!)}
            />
          )}
        </div>
      </div>
      <div
        ref={stage}
        className="culmen-media-viewer__stage"
        data-zoomed={zoom ? "" : undefined}
        role={zoom ? "region" : undefined}
        aria-label={zoom ? t("mediaViewer.stage", { name: mediaName(item!) }) : undefined}
        tabIndex={zoom ? 0 : undefined}
        onPointerDown={(event) => {
          touch.current =
            event.pointerType === "touch" &&
            event.isPrimary &&
            !zoom &&
            !(event.target instanceof HTMLVideoElement)
              ? { x: event.clientX, y: event.clientY }
              : undefined;
        }}
        onPointerCancel={() => {
          touch.current = undefined;
        }}
        onPointerUp={(event) => {
          const from = touch.current;
          if (!from) return;
          touch.current = undefined;
          const [x, y] = [event.clientX - from.x, event.clientY - from.y];
          const next = swipeTarget(index, x, y, event.currentTarget);
          if (next !== undefined) show(next, changeFrom("swipe", event.nativeEvent));
        }}
      >
        {!src ? null : broken ? (
          <p className="culmen-media-viewer__error">
            {t("mediaViewer.failed", { name: mediaName(item!) })}
          </p>
        ) : isVideo ? (
          <Video
            key={src}
            src={src}
            alt={item!.alt}
            poster={item!.poster}
            captions={item!.captions}
            onFail={fail}
          />
        ) : (
          <Picture key={src} src={src} alt={item!.alt} onFail={fail} onZoom={toggleZoom} />
        )}
      </div>
      {items.length > 1 && (
        <>
          <IconButton
            className="culmen-media-viewer__previous"
            variant="outline"
            icon={chevronLeftIcon}
            tooltip={false}
            aria-label={t("mediaViewer.previous")}
            disabled={index === 0}
            onClick={(event) => press(-1, event)}
          />
          <IconButton
            className="culmen-media-viewer__next"
            variant="outline"
            icon={chevronRightIcon}
            tooltip={false}
            aria-label={t("mediaViewer.next")}
            disabled={index === items.length - 1}
            onClick={(event) => press(1, event)}
          />
        </>
      )}
    </div>
  );
}
