"use client";

import { announce, pdfViewerMessages, safeUrl, type ChangeDetails } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  createPdfView,
  isFindKey,
  pdfStart,
  type PdfStatus,
  type PdfView,
  type PdfViewState,
} from "@culmen/core/engines/pdf";
import { downloadIcon, searchIcon, zoomInIcon, zoomOutIcon } from "@culmen/icons";
import { useCallback, useEffect, useEffectEvent, useId, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { ButtonLink } from "../button-link/button-link.tsx";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Link } from "../link/link.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useNotice } from "../speak.ts";
import { useKeptCallback } from "../use-kept.ts";
import { PageField } from "./page-field.tsx";
import { PdfSearch } from "./pdf-search.tsx";
import type { PdfViewerProps } from "./types.ts";

function Notice({
  fileName,
  status,
  address,
}: {
  fileName: string;
  status: Exclude<PdfStatus, "ready">;
  address: string | undefined;
}) {
  const { t } = useMessages(pdfViewerMessages);
  const message = t(`pdfViewer.${status}`, { name: fileName });
  const region = useNotice<HTMLParagraphElement>(() => (status === "loading" ? "" : message));
  return (
    <div className="culmen-pdf-viewer__notice">
      <p className="culmen-pdf-viewer__message" role="status" ref={region}>
        {message}
      </p>
      {status !== "loading" && address !== undefined && (
        <Link href={address} download={fileName} target="_blank" rel="noopener noreferrer">
          {t("pdfViewer.download")}
        </Link>
      )}
    </div>
  );
}

function Missing() {
  const { t } = useMessages(pdfViewerMessages);
  const region = useNotice<HTMLParagraphElement>();
  return (
    <p className="culmen-pdf-viewer__missing" role="status" ref={region}>
      {t("pdfViewer.missing")}
    </p>
  );
}

export function PdfViewer({
  fileName,
  src,
  library,
  assets,
  page,
  defaultPage = 1,
  onPageChange,
  marks,
  mark,
  defaultMark = null,
  onMarkChange,
  actions,
  className,
  onKeyDown,
  ref,
  ...rest
}: PdfViewerProps) {
  const { t, locale } = useMessages(pdfViewerMessages);
  const searchId = useId();
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const viewport = useRef<HTMLDivElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const view = useRef<PdfView>(null);
  const [state, setState] = useState<PdfViewState>(pdfStart);
  const [own, setOwn] = useState({ src, page: defaultPage });
  const [ownMark, setOwnMark] = useState(defaultMark);
  const [isSearching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const isReady = state.status === "ready";
  const address = typeof src === "string" ? safeUrl(src) : state.address;
  const wantedPage = page ?? (own.src === src ? own.page : defaultPage);
  const wantedMark = mark === undefined ? ownMark : mark;
  const zoom = new Intl.NumberFormat(locale, { style: "percent" }).format(
    Math.round(state.zoom * 100) / 100,
  );

  const movePage = (next: number, details: ChangeDetails<"scroll" | "input-change">) => {
    onPageChange?.(next, details);
    if (!details.canceled) setOwn({ src, page: next });
  };
  const scrollPage = useEffectEvent((next: number) => movePage(next, changeFrom("scroll")));
  const leaveMark = useEffectEvent(() => {
    const details = changeFrom("scroll");
    onMarkChange?.(null, details);
    if (!details.canceled) setOwnMark(null);
  });
  const say = useEffectEvent((shown: number) =>
    announce(t("pdfViewer.shown", { page: shown }), {
      from: root.current!,
      level: "quiet",
      topic: root.current,
    }),
  );
  const words = isSearching ? query : "";
  const open = useEffectEvent((file: typeof src) => {
    const shown = createPdfView(viewport.current!, pages.current!, {
      src: file,
      library,
      assets,
      pageLabel: (number) => t("pdfViewer.pageLabel", { page: number }),
      linkLabel: () => t("pdfViewer.link"),
      brokenLabel: () => t("pdfViewer.broken"),
      onState: setState,
      onPage: (next) => scrollPage(next),
      onShown: (number) => say(number),
      onLeave: () => leaveMark(),
    });
    shown.goTo(wantedPage);
    shown.setMarks(marks ?? []);
    shown.show(wantedMark);
    shown.search(words);
    return shown;
  });
  useEffect(() => {
    const next = open(src);
    view.current = next;
    return () => {
      next.stop();
      setState(pdfStart);
    };
  }, [src]);
  useEffect(() => view.current?.goTo(wantedPage), [wantedPage]);
  useEffect(() => view.current?.setMarks(marks ?? []), [marks]);
  useEffect(() => view.current?.show(wantedMark), [wantedMark]);
  useEffect(() => view.current?.search(words), [words]);

  const go = useKeptCallback((next: number, event: Event) =>
    movePage(next, changeFrom("input-change", event)),
  );
  const step = useCallback((direction: 1 | -1) => view.current?.step(direction), []);
  const openSearch = () => {
    flushSync(() => setSearching(true));
    root.current!.querySelector<HTMLInputElement>(".culmen-pdf-viewer__query")?.select();
  };
  const closeSearch = useCallback(() => {
    setSearching(false);
    root.current!.querySelector<HTMLElement>(".culmen-pdf-viewer__find")?.focus();
  }, []);

  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-pdf-viewer", className)}
      data-state={state.status}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || !isReady || !isFindKey(event.nativeEvent)) return;
        event.preventDefault();
        openSearch();
      }}
    >
      <div className="culmen-pdf-viewer__bar">
        <PageField page={state.page} count={state.pageCount} disabled={!isReady} onGo={go} />
        <div className="culmen-pdf-viewer__actions">
          <IconButton
            icon={zoomOutIcon}
            aria-label={t("pdfViewer.zoomOut")}
            size="sm"
            disabled={!isReady}
            onClick={() => view.current?.zoom(-1)}
          />
          <Button
            className="culmen-pdf-viewer__zoom"
            variant="ghost"
            size="sm"
            aria-label={t("pdfViewer.fit", { zoom })}
            aria-pressed={state.isFitted ? "true" : "false"}
            disabled={!isReady}
            onClick={() => view.current?.zoom("fit")}
          >
            {zoom}
          </Button>
          <IconButton
            icon={zoomInIcon}
            aria-label={t("pdfViewer.zoomIn")}
            size="sm"
            disabled={!isReady}
            onClick={() => view.current?.zoom(1)}
          />
          <IconButton
            className="culmen-pdf-viewer__find"
            icon={searchIcon}
            aria-label={t("pdfViewer.find")}
            aria-expanded={isSearching ? "true" : "false"}
            aria-controls={isSearching ? searchId : undefined}
            size="sm"
            disabled={!isReady}
            onClick={() => (isSearching ? closeSearch() : openSearch())}
          />
          {address !== undefined && (
            <ButtonLink
              className="culmen-icon-button"
              variant="ghost"
              size="sm"
              href={address}
              download={fileName}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("pdfViewer.download")}
            >
              <Icon icon={downloadIcon} size="sm" decorative />
            </ButtonLink>
          )}
          {actions}
        </div>
      </div>
      {isSearching && (
        <PdfSearch
          id={searchId}
          query={query}
          search={state.search}
          onQuery={setQuery}
          onStep={step}
          onClose={closeSearch}
        />
      )}
      <div className="culmen-pdf-viewer__stage">
        <div
          ref={viewport}
          className="culmen-pdf-viewer__viewport"
          role="region"
          aria-label={fileName}
          tabIndex={0}
        >
          <div ref={pages} className="culmen-pdf-viewer__pages" />
        </div>
        {state.status !== "ready" && (
          <Notice fileName={fileName} status={state.status} address={address} />
        )}
        {state.missing !== null && <Missing />}
      </div>
    </div>
  );
}
