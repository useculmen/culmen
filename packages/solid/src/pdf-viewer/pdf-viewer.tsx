import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  flush,
  omit,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { announce, pdfViewerMessages, safeUrl, type ChangeDetails } from "@culmen/core";
import {
  createPdfView,
  isFindKey,
  pdfStart,
  type PdfLoader,
  type PdfMark,
  type PdfView,
  type PdfViewState,
} from "@culmen/core/engines/pdf";
import { downloadIcon, searchIcon, zoomInIcon, zoomOutIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { ButtonLink } from "../button-link/button-link.tsx";
import { callHandler, changeFrom } from "../change.ts";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Link } from "../link/link.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createNotice } from "../speaker.ts";
import { PageField } from "./page-field.tsx";
import { PdfSearch } from "./pdf-search.tsx";

export interface PdfViewerProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  fileName: string;
  src: string | Blob | undefined;
  library: PdfLoader;
  assets?: string | undefined;
  page?: number | undefined;
  defaultPage?: number | undefined;
  onPageChange?:
    | ((page: number, details: ChangeDetails<"scroll" | "input-change">) => void)
    | undefined;
  marks?: readonly PdfMark[] | undefined;
  mark?: string | null | undefined;
  defaultMark?: string | null | undefined;
  onMarkChange?: ((mark: string | null, details: ChangeDetails<"scroll">) => void) | undefined;
  actions?: JSX.Element;
}

export function PdfViewer(props: PdfViewerProps) {
  const { t, locale } = useMessages(pdfViewerMessages);
  const rest = omit(
    props,
    "fileName",
    "src",
    "library",
    "assets",
    "page",
    "defaultPage",
    "onPageChange",
    "marks",
    "mark",
    "defaultMark",
    "onMarkChange",
    "actions",
    "class",
    "onKeyDown",
  );
  const searchId = createUniqueId();
  let root!: HTMLDivElement;
  let viewport!: HTMLDivElement;
  let pages!: HTMLDivElement;
  const src = createMemo(() => props.src);
  const [view, setView] = createSignal<PdfView>();
  const [state, setState] = createSignal<PdfViewState>(pdfStart);
  const [ownPage, setOwnPage] = createSignal(untrack(() => props.defaultPage ?? 1));
  const [ownMark, setOwnMark] = createSignal(untrack(() => props.defaultMark ?? null));
  const [isSearching, setSearching] = createSignal(false);
  const [query, setQuery] = createSignal("");
  const status = createMemo(() => state().status);
  const search = createMemo(() => state().search);
  const isReady = () => status() === "ready";
  const address = createMemo(() => {
    const given = src();
    return typeof given === "string" ? safeUrl(given) : state().address;
  });
  const zoom = () =>
    new Intl.NumberFormat(locale(), { style: "percent" }).format(
      Math.round(state().zoom * 100) / 100,
    );

  const movePage = (page: number, details: ChangeDetails<"scroll" | "input-change">) => {
    untrack(() => props.onPageChange)?.(page, details);
    if (!details.canceled) setOwnPage(page);
  };

  createEffect(src, (file, before) => {
    if (before !== undefined) setOwnPage(untrack(() => props.defaultPage ?? 1));
    const next = createPdfView(viewport, pages, {
      src: file,
      library: () => untrack(() => props.library)(),
      assets: untrack(() => props.assets),
      pageLabel: (page) => t("pdfViewer.pageLabel", { page }),
      linkLabel: () => t("pdfViewer.link"),
      brokenLabel: () => t("pdfViewer.broken"),
      onState: setState,
      onPage: (page) => movePage(page, changeFrom("scroll")),
      onShown: (page) =>
        announce(t("pdfViewer.shown", { page }), { from: root, level: "quiet", topic: root }),
      onLeave: () => {
        const details = changeFrom("scroll");
        untrack(() => props.onMarkChange)?.(null, details);
        if (!details.canceled) setOwnMark(null);
      },
    });
    setView(next);
    return () => {
      next.stop();
      setState(pdfStart);
    };
  });
  createEffect(
    () => [view(), props.page ?? ownPage()] as const,
    ([shown, page]) => shown?.goTo(page),
  );
  createEffect(
    () => [view(), props.marks ?? []] as const,
    ([shown, marks]) => shown?.setMarks(marks),
  );
  createEffect(
    () => [view(), props.mark === undefined ? ownMark() : props.mark] as const,
    ([shown, mark]) => shown?.show(mark),
  );
  createEffect(
    () => [view(), isSearching() ? query() : ""] as const,
    ([shown, words]) => shown?.search(words),
  );

  const openSearch = () => {
    setSearching(true);
    flush();
    root.querySelector<HTMLInputElement>(".culmen-pdf-viewer__query")?.select();
  };
  const closeSearch = () => {
    setSearching(false);
    root.querySelector<HTMLElement>(".culmen-pdf-viewer__find")?.focus();
  };

  return (
    <div
      {...rest}
      ref={[props.ref, (element: HTMLDivElement) => (root = element)]}
      class={["culmen-pdf-viewer", props.class]}
      data-state={status()}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        if (event.defaultPrevented || !isReady() || !isFindKey(event)) return;
        event.preventDefault();
        openSearch();
      }}
    >
      <div class="culmen-pdf-viewer__bar">
        <PageField
          page={state().page}
          count={state().pageCount}
          disabled={!isReady()}
          onGo={(page, event) => movePage(page, changeFrom("input-change", event))}
        />
        <div class="culmen-pdf-viewer__actions">
          <IconButton
            icon={zoomOutIcon}
            aria-label={t("pdfViewer.zoomOut")}
            size="sm"
            disabled={!isReady()}
            onClick={() => view()?.zoom(-1)}
          />
          <Button
            class="culmen-pdf-viewer__zoom"
            variant="ghost"
            size="sm"
            aria-label={t("pdfViewer.fit", { zoom: zoom() })}
            aria-pressed={state().isFitted ? "true" : "false"}
            disabled={!isReady()}
            onClick={() => view()?.zoom("fit")}
          >
            {zoom()}
          </Button>
          <IconButton
            icon={zoomInIcon}
            aria-label={t("pdfViewer.zoomIn")}
            size="sm"
            disabled={!isReady()}
            onClick={() => view()?.zoom(1)}
          />
          <IconButton
            class="culmen-pdf-viewer__find"
            icon={searchIcon}
            aria-label={t("pdfViewer.find")}
            aria-expanded={isSearching() ? "true" : "false"}
            aria-controls={isSearching() ? searchId : undefined}
            size="sm"
            disabled={!isReady()}
            onClick={() => (isSearching() ? closeSearch() : openSearch())}
          />
          <Show when={address()}>
            {(href) => (
              <ButtonLink
                class="culmen-icon-button"
                variant="ghost"
                size="sm"
                href={href()}
                download={props.fileName}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("pdfViewer.download")}
              >
                <Icon icon={downloadIcon} size="sm" decorative />
              </ButtonLink>
            )}
          </Show>
          {props.actions}
        </div>
      </div>
      <Show when={isSearching()}>
        <PdfSearch
          id={searchId}
          query={query()}
          search={search()}
          onQuery={setQuery}
          onStep={(direction) => view()?.step(direction)}
          onClose={closeSearch}
        />
      </Show>
      <div class="culmen-pdf-viewer__stage">
        <div
          ref={viewport}
          class="culmen-pdf-viewer__viewport"
          role="region"
          aria-label={props.fileName}
          tabindex="0"
        >
          <div ref={pages} class="culmen-pdf-viewer__pages" />
        </div>
        <Show when={!isReady()}>
          <div class="culmen-pdf-viewer__notice">
            <p
              class="culmen-pdf-viewer__message"
              role="status"
              ref={createNotice(undefined, () =>
                untrack(status) === "loading"
                  ? ""
                  : t(`pdfViewer.${untrack(status) as "failed"}`, { name: props.fileName }),
              )}
            >
              {t(`pdfViewer.${status() as "loading"}`, { name: props.fileName })}
            </p>
            <Show when={status() !== "loading" && address()}>
              {(href) => (
                <Link
                  href={href()}
                  download={props.fileName}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("pdfViewer.download")}
                </Link>
              )}
            </Show>
          </div>
        </Show>
        <Show when={state().missing !== null}>
          <p class="culmen-pdf-viewer__missing" role="status" ref={createNotice()}>
            {t("pdfViewer.missing")}
          </p>
        </Show>
      </div>
    </div>
  );
}
