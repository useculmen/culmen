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
  artifactKey,
  artifactNews,
  artifactPanelMessages,
  copyArtifacts,
  createChange,
  createScrollPlaces,
  isArtifactKind,
  newestVersion,
  orderedVersions,
  rowInPlaceOf,
  versionBeside,
  versionToShow,
  type ArtifactNews,
  type ArtifactPlace,
  type ArtifactRow,
  type ArtifactShown,
  type ArtifactStatus,
  type ArtifactVersionRow,
  type ChangeDetails,
} from "@culmen/core";
import {
  chevronDownIcon,
  chevronLeftIcon,
  chevronRightIcon,
  chevronsUpDownIcon,
  closeIcon,
  moreHorizontalIcon,
  type IconSource,
} from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { callHandler, changeFrom } from "../change.ts";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";
import { MenuButton } from "./menu-button.tsx";

export type ArtifactPanelChangeReason =
  | "item-press"
  | "item-removed"
  | "artifact-change"
  | "previous-press"
  | "next-press"
  | "newest-press"
  | "version-added"
  | "close-press";

type Change = ChangeDetails<ArtifactPanelChangeReason>;

export interface ArtifactAction {
  value: string;
  label: string;
  icon?: IconSource;
  disabled?: boolean;
}

export interface ArtifactPanelProps extends Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "children" | "onChange"
> {
  items: readonly ArtifactRow[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: Change) => void;
  version?: number | null;
  defaultVersion?: number | null;
  onVersionChange?: (version: number | null, details: Change) => void;
  view?: string | null;
  defaultView?: string | null;
  onViewChange?: (view: string | null, details: Change) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: Change) => void;
  actions?: readonly ArtifactAction[];
  onAction?: (action: string, shown: ArtifactShown) => void;
  empty?: JSX.Element;
  children?: JSX.Element | ((shown: ArtifactShown) => JSX.Element);
}

const detail = (...texts: (string | undefined)[]) => texts.filter(Boolean).join(" · ");

const focusable =
  'a[href], button:enabled, input:enabled, select:enabled, textarea:enabled, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

const focusableBefore = (element: HTMLElement) =>
  [...document.querySelectorAll<HTMLElement>(focusable)]
    .filter((other) => element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_PRECEDING)
    .toReversed();

const steps: Record<string, (index: number, count: number) => number> = {
  Next: (index, count) => (index + 1) % count,
  Previous: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_, count) => count - 1,
};

export function ArtifactPanel(props: ArtifactPanelProps) {
  const { t } = useMessages(artifactPanelMessages);
  const rest = omit(
    props,
    "items",
    "value",
    "defaultValue",
    "onValueChange",
    "version",
    "defaultVersion",
    "onVersionChange",
    "view",
    "defaultView",
    "onViewChange",
    "open",
    "defaultOpen",
    "onOpenChange",
    "actions",
    "onAction",
    "empty",
    "children",
    "class",
    "onFocusIn",
    "onFocusOut",
    "ref",
  );
  const titleId = createUniqueId();
  const olderId = createUniqueId();
  const contentId = createUniqueId();
  const viewId = createUniqueId();
  const places = new Map<string, ArtifactPlace & { key: string }>();
  const scroll = createScrollPlaces();
  const [ownOpen, setOwnOpen] = createSignal(untrack(() => props.defaultOpen ?? true));
  const [ownValue, setOwnValue] = createSignal(untrack(() => props.defaultValue ?? null));
  const [ownView, setOwnView] = createSignal(untrack(() => props.defaultView ?? null));
  const [news, setNews] = createSignal<ArtifactNews[]>([]);
  let viewport: HTMLDivElement | undefined;
  let emptyText: HTMLParagraphElement | undefined;
  let focused: HTMLElement | undefined;
  let opener: HTMLElement | undefined;

  const rows = createMemo(() => copyArtifacts(props.items));
  const open = () => props.open ?? ownOpen();
  const wanted = () => props.value ?? ownValue();
  const at = createMemo<{ id: string | null; ids: readonly string[] }>((last) => {
    const ids = rows().map(({ id }) => id);
    const id = wanted();
    if (id !== null && ids.includes(id)) return { id, ids };
    if (last?.id == null) return { id: ids[0] ?? null, ids };
    return { id: ids.includes(last.id) ? last.id : rowInPlaceOf(last.id, last.ids, ids), ids };
  });
  const id = createMemo(() => at().id);
  const row = createMemo(() => rows().find((item) => item.id === id()));

  const placeOf = (artifact: string) => {
    const place = places.get(artifact);
    return place && { ...place, reading: scroll.isAway(place.key) };
  };
  let first = true;
  const [ownVersion, setOwnVersion] = createSignal<number | null>(() => {
    const artifact = id();
    return untrack(() => {
      const given = first ? (props.defaultVersion ?? null) : null;
      first = false;
      const item = rows().find((entry) => entry.id === artifact);
      return given ?? (item ? versionToShow(item, placeOf(item.id)) : null);
    });
  });
  const newest = createMemo(() => {
    const item = row();
    return (item && newestVersion(item)?.version) ?? null;
  });
  const version = createMemo(() => {
    const chosen = props.version ?? ownVersion();
    return row()?.versions.some((entry) => entry.version === chosen) ? chosen : newest();
  });
  const views = () => row()?.views ?? [];
  const view = createMemo(() => {
    const chosen = props.view ?? ownView();
    return (views().find(({ value }) => value === chosen) ?? views()[0])?.value ?? null;
  });
  const shown = createMemo(
    (): ArtifactShown | undefined => {
      const artifact = id();
      return artifact === null ? undefined : { id: artifact, version: version(), view: view() };
    },
    { equals: (a, b) => a === b || (!!a && !!b && artifactKey(a) === artifactKey(b)) },
  );
  const status = (): ArtifactStatus =>
    row()?.versions.find((entry) => entry.version === version())?.status ?? "ready";
  const older = () => version() !== newest();

  const showVersion = (next: number, details: Change) => {
    props.onVersionChange?.(next, details);
    if (!details.canceled) setOwnVersion(next);
  };
  const showArtifact = (next: string | null, details: Change) => {
    const before = version();
    props.onValueChange?.(next, details);
    if (details.canceled) return;
    setOwnValue(next);
    const item = rows().find((entry) => entry.id === next);
    const opened = item ? versionToShow(item, placeOf(item.id)) : null;
    if (opened !== before)
      props.onVersionChange?.(
        opened,
        createChange("artifact-change", { source: details.source, event: details.event }),
      );
  };
  const showView = (next: string, details: Change) => {
    props.onViewChange?.(next, details);
    if (!details.canceled) setOwnView(next);
  };
  const close = (event: Event) => {
    const details = changeFrom("close-press", event);
    props.onOpenChange?.(false, details);
    if (!details.canceled) setOwnOpen(false);
  };
  const step = (by: 1 | -1, event: Event) => {
    const item = row();
    const next = item && versionBeside(item, version(), by);
    if (next !== undefined)
      showVersion(next, changeFrom(by === 1 ? "next-press" : "previous-press", event));
  };

  const isReading = (key: string) => {
    if (!viewport) return false;
    const active = document.activeElement;
    const selection = document.getSelection();
    return (
      scroll.isAway(key) ||
      (active !== viewport && viewport.contains(active)) ||
      (selection !== null && !selection.isCollapsed && viewport.contains(selection.anchorNode))
    );
  };

  let known = untrack(rows);
  let knownIds = untrack(() => at().ids);
  createEffect(
    () => ({
      items: rows(),
      item: row(),
      at: at(),
      wanted: wanted(),
      shown: shown(),
      newest: newest(),
      open: open(),
    }),
    (now) => {
      const before = knownIds;
      knownIds = now.at.ids;
      if (now.wanted !== null && before.includes(now.wanted) && !knownIds.includes(now.wanted))
        queueMicrotask(() => showArtifact(now.at.id, createChange("item-removed")));

      const found = artifactNews(known, now.items);
      known = now.items;
      if (!now.open) setNews([]);
      else if (found.length > 0) setNews(found);

      if (now.shown && now.item) {
        const { id: artifact, version: current } = now.shown;
        const key = artifactKey(now.shown);
        const last = places.get(artifact);
        scroll.show(key);
        places.set(artifact, { version: current, newest: now.newest, key, reading: false });
        if (last && last.version === current && last.newest !== now.newest) {
          const next = versionToShow(now.item, { ...last, reading: isReading(key) });
          if (next !== null && next !== current)
            queueMicrotask(() => showVersion(next, createChange("version-added")));
        }
      }

      const lost = focused;
      queueMicrotask(() => {
        if (!lost || lost.isConnected || document.activeElement !== document.body) return;
        (viewport ?? emptyText)?.focus({ preventScroll: true });
      });
    },
  );

  const kindOf = ({ kind }: ArtifactRow) =>
    isArtifactKind(kind) ? t(`artifactPanel.${kind}`) : kind;
  const stateOf = (entry: ArtifactVersionRow | undefined) =>
    entry?.status && entry.status !== "ready" ? t(`artifactPanel.${entry.status}`) : undefined;
  const announcement = (found: readonly ArtifactNews[]) => {
    const [only] = found;
    if (!only) return "";
    const { title, status: result, version: number, versions } = only;
    if (found.length > 1) return t("artifactPanel.severalNew", { count: found.length });
    if (versions > 1)
      return t(result === "ready" ? "artifactPanel.versionReady" : "artifactPanel.versionFailed", {
        title,
        version: number,
      });
    return t(result === "ready" ? "artifactPanel.isReady" : "artifactPanel.isFailed", { title });
  };

  const moveView = (event: KeyboardEvent & { currentTarget: HTMLDivElement }) => {
    const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? "Left" : "Right";
    const name = event.key.startsWith("Arrow")
      ? event.key === `Arrow${forward}`
        ? "Next"
        : /Left|Right/.test(event.key)
          ? "Previous"
          : ""
      : event.key;
    const move = steps[name];
    if (!move || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const list = views();
    const index = move(
      list.findIndex(({ value }) => value === view()),
      list.length,
    );
    const details = changeFrom("item-press", event);
    const next = list[index]!.value;
    if (next !== view()) showView(next, details);
    if (!details.canceled) event.currentTarget.querySelectorAll("button")[index]?.focus();
  };

  function Content() {
    let frame!: HTMLDivElement;
    let content!: HTMLDivElement;
    onSettled(() => {
      viewport = frame;
      const detach = scroll.attach(frame, content);
      return () => {
        detach();
        viewport = undefined;
      };
    });
    const given = createMemo(() => ({ children: props.children }));
    const renderer = () => {
      const { children } = given();
      return typeof children === "function" && children.length > 0
        ? (children as (shown: ArtifactShown) => JSX.Element)
        : undefined;
    };
    const hasViews = () => views().length > 1;
    return (
      <div
        ref={frame}
        id={contentId}
        class="culmen-artifact-panel__viewport"
        role={hasViews() ? "tabpanel" : "group"}
        aria-labelledby={
          hasViews() ? `${viewId}-${views().findIndex(({ value }) => value === view())}` : titleId
        }
        aria-busy={status() === "writing" ? "true" : undefined}
        tabindex="0"
      >
        <div ref={content} class="culmen-artifact-panel__content">
          <Show when={renderer()} fallback={given().children as JSX.Element} keyed>
            {(render) => (
              <Show when={shown()} keyed>
                {(now) => render(now)}
              </Show>
            )}
          </Show>
        </div>
      </div>
    );
  }

  function Panel() {
    let root!: HTMLElement;
    onSettled(() => () => {
      if (!root.contains(document.activeElement)) return;
      const targets = [opener, ...focusableBefore(root)];
      focused = opener = undefined;
      queueMicrotask(() => {
        if (document.activeElement !== document.body) return;
        targets.find((target) => target?.isConnected && target.checkVisibility())?.focus();
      });
    });
    return (
      <section
        aria-labelledby={titleId}
        {...rest}
        ref={[props.ref, (element) => (root = element)]}
        class={["culmen-artifact-panel", props.class]}
        onFocusIn={(event) => {
          const from = event.relatedTarget;
          if (from instanceof HTMLElement && !event.currentTarget.contains(from)) opener = from;
          focused = event.target as HTMLElement;
          callHandler(props.onFocusIn, event);
        }}
        onFocusOut={(event) => {
          const next = event.relatedTarget;
          if (next instanceof Element && !event.currentTarget.contains(next)) focused = undefined;
          callHandler(props.onFocusOut, event);
        }}
      >
        <header class="culmen-artifact-panel__header">
          <div class="culmen-artifact-panel__bar">
            <h2 class="culmen-artifact-panel__heading">
              <Show
                when={rows().length > 1 && row()}
                fallback={
                  <span class="culmen-artifact-panel__title" id={titleId}>
                    {row()?.title ?? t("artifactPanel.label")}
                  </span>
                }
              >
                {(item) => (
                  <MenuButton
                    class="culmen-artifact-panel__switch"
                    menuLabel={t("artifactPanel.label")}
                    items={rows().map((entry) => ({
                      value: entry.id,
                      label: entry.title,
                      detail: detail(kindOf(entry), stateOf(newestVersion(entry))),
                    }))}
                    value={id()}
                    onPick={(next, origin) => {
                      if (next !== id()) showArtifact(next, createChange("item-press", origin));
                    }}
                  >
                    <span class="culmen-artifact-panel__title" id={titleId}>
                      {item().title}
                    </span>
                    <span class="culmen-artifact-panel__position">
                      {t("artifactPanel.position", {
                        position: at().ids.indexOf(item().id) + 1,
                        total: at().ids.length,
                      })}
                    </span>
                    <Icon icon={chevronsUpDownIcon} size="sm" decorative />
                  </MenuButton>
                )}
              </Show>
            </h2>
            <Show when={row() && props.actions?.length}>
              <div
                class="culmen-artifact-panel__actions"
                role="group"
                aria-label={t("artifactPanel.actions")}
                data-collapsible={props.actions!.length > 1 ? "" : undefined}
              >
                <For each={props.actions} keyed={(action) => action.value}>
                  {(action) => {
                    const press = () => {
                      const now = shown();
                      if (now && !action().disabled) props.onAction?.(action().value, now);
                    };
                    return (
                      <Show
                        when={action().icon}
                        fallback={
                          <Button
                            class="culmen-artifact-panel__action"
                            variant="ghost"
                            size="sm"
                            aria-disabled={action().disabled ? "true" : undefined}
                            onClick={press}
                          >
                            {action().label}
                          </Button>
                        }
                      >
                        {(icon) => (
                          <IconButton
                            class="culmen-artifact-panel__action"
                            icon={icon()}
                            size="sm"
                            aria-label={action().label}
                            aria-disabled={action().disabled ? "true" : undefined}
                            onClick={press}
                          />
                        )}
                      </Show>
                    );
                  }}
                </For>
                <Show when={props.actions!.length > 1}>
                  <MenuButton
                    class="culmen-button culmen-icon-button culmen-artifact-panel__more"
                    data-variant="ghost"
                    data-size="sm"
                    aria-label={t("artifactPanel.more")}
                    menuLabel={t("artifactPanel.actions")}
                    items={props.actions!}
                    onPick={(action) => {
                      const now = shown();
                      if (now) props.onAction?.(action, now);
                    }}
                  >
                    <span class="culmen-button__label">
                      <Icon icon={moreHorizontalIcon} size="sm" decorative />
                    </span>
                  </MenuButton>
                </Show>
              </div>
            </Show>
            <IconButton
              class="culmen-artifact-panel__close"
              icon={closeIcon}
              size="sm"
              aria-label={t("artifactPanel.close")}
              onClick={close}
            />
          </div>
          <Show when={row()}>
            {(item) => (
              <div class="culmen-artifact-panel__meta">
                <span class="culmen-artifact-panel__kind">{kindOf(item())}</span>
                <Show when={status() !== "ready"}>
                  <span class="culmen-artifact-panel__status" data-status={status()}>
                    {t(status() === "failed" ? "artifactPanel.failed" : "artifactPanel.writing")}
                  </span>
                </Show>
                <Show when={version() !== null}>
                  <Show
                    when={item().versions.length > 1}
                    fallback={
                      <span class="culmen-artifact-panel__version">
                        {t("artifactPanel.version", { version: version()! })}
                      </span>
                    }
                  >
                    <div
                      class="culmen-artifact-panel__versions"
                      role="group"
                      aria-label={t("artifactPanel.versions")}
                    >
                      <IconButton
                        class="culmen-artifact-panel__step"
                        icon={chevronLeftIcon}
                        size="sm"
                        aria-label={t("artifactPanel.previous")}
                        aria-disabled={
                          versionBeside(item(), version(), -1) === undefined ? "true" : undefined
                        }
                        onClick={(event) => step(-1, event)}
                      />
                      <MenuButton
                        class="culmen-button culmen-artifact-panel__version"
                        data-variant="ghost"
                        data-size="sm"
                        aria-describedby={older() ? olderId : undefined}
                        menuLabel={t("artifactPanel.versions")}
                        items={orderedVersions(item())
                          .toReversed()
                          .map((entry) => ({
                            value: String(entry.version),
                            label: t("artifactPanel.version", { version: entry.version }),
                            detail: detail(
                              entry.version === newest() ? t("artifactPanel.newest") : undefined,
                              stateOf(entry),
                              entry.note,
                            ),
                          }))}
                        value={String(version())}
                        onPick={(next, origin) => {
                          if (Number(next) !== version())
                            showVersion(Number(next), createChange("item-press", origin));
                        }}
                      >
                        <span class="culmen-button__label">
                          {t("artifactPanel.version", { version: version()! })}
                        </span>
                        <Icon
                          class="culmen-button__icon"
                          icon={chevronDownIcon}
                          size="sm"
                          decorative
                        />
                      </MenuButton>
                      <IconButton
                        class="culmen-artifact-panel__step"
                        icon={chevronRightIcon}
                        size="sm"
                        aria-label={t("artifactPanel.next")}
                        aria-disabled={
                          versionBeside(item(), version(), 1) === undefined ? "true" : undefined
                        }
                        onClick={(event) => step(1, event)}
                      />
                    </div>
                  </Show>
                </Show>
                <Show when={views().length > 1}>
                  <div
                    class="culmen-tabs culmen-artifact-panel__views"
                    data-orientation="horizontal"
                  >
                    <div
                      class="culmen-tabs__list"
                      role="tablist"
                      aria-label={t("artifactPanel.views")}
                      onKeyDown={moveView}
                    >
                      <For each={views()} keyed={(entry) => entry.value}>
                        {(entry, index) => {
                          const selected = () => entry().value === view();
                          return (
                            <button
                              class="culmen-tabs__tab"
                              type="button"
                              role="tab"
                              id={`${viewId}-${index()}`}
                              aria-selected={selected() ? "true" : "false"}
                              aria-controls={selected() ? contentId : undefined}
                              tabindex={selected() ? 0 : -1}
                              data-selected={selected() ? "" : undefined}
                              onClick={(event) => {
                                if (!selected())
                                  showView(entry().value, changeFrom("item-press", event));
                              }}
                            >
                              {entry().label}
                            </button>
                          );
                        }}
                      </For>
                    </div>
                  </div>
                </Show>
              </div>
            )}
          </Show>
        </header>
        <Show
          when={row()}
          fallback={
            <p class="culmen-artifact-panel__empty" tabindex="-1" ref={emptyText}>
              {props.empty ?? t("artifactPanel.empty")}
            </p>
          }
        >
          <Content />
        </Show>
        <Show when={row() && status() === "failed"}>
          <p class="culmen-artifact-panel__problem">{t("artifactPanel.problem")}</p>
        </Show>
        <Show when={older()}>
          <div class="culmen-artifact-panel__older">
            <span class="culmen-artifact-panel__older-text" id={olderId}>
              {t("artifactPanel.older", { version: version()!, newest: newest()! })}
            </span>
            <Button
              class="culmen-artifact-panel__show-newest"
              variant="outline"
              size="sm"
              onClick={(event) => showVersion(newest()!, changeFrom("newest-press", event))}
            >
              {t("artifactPanel.showNewest")}
            </Button>
          </div>
        </Show>
        <LiveRegion topic={news()}>
          <Show when={news().length > 0 && news()} keyed>
            {(found) => <span>{announcement(found)}</span>}
          </Show>
        </LiveRegion>
      </section>
    );
  }

  return (
    <Show when={open()}>
      <Panel />
    </Show>
  );
}
