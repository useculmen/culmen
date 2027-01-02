"use client";

import {
  artifactKey,
  artifactNews,
  artifactPanelMessages,
  createChange,
  isArtifactKind,
  newestVersion,
  orderedVersions,
  rowInPlaceOf,
  versionBeside,
  type ArtifactNews,
  type ArtifactRow,
  type ArtifactShown,
  type ArtifactVersionRow,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  chevronDownIcon,
  chevronLeftIcon,
  chevronRightIcon,
  chevronsUpDownIcon,
  closeIcon,
  moreHorizontalIcon,
} from "@culmen/icons";
import {
  Fragment,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useKept } from "../use-kept.ts";
import { MenuButton } from "./menu-button.tsx";
import { createPanelPlaces, type PanelPlaces } from "./panel-places.ts";
import type { ArtifactAction, ArtifactPanelChange, ArtifactPanelProps } from "./types.ts";

interface Place {
  id: string | null;
  ids: readonly string[];
}

const joined = (...texts: (string | undefined)[]) => texts.filter(Boolean).join(" · ");

const isSameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value, index) => value === b[index]);

const placeAmong = (wanted: string | null, last: Place, ids: readonly string[]): string | null => {
  if (wanted !== null && ids.includes(wanted)) return wanted;
  if (last.id === null) return ids[0] ?? null;
  return ids.includes(last.id) ? last.id : rowInPlaceOf(last.id, last.ids, ids);
};

const steps: Record<string, (index: number, count: number) => number> = {
  Next: (index, count) => (index + 1) % count,
  Previous: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_, count) => count - 1,
};

function Section({ places, ref, ...rest }: ComponentProps<"section"> & { places: PanelPlaces }) {
  const root = useRef<HTMLElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  useLayoutEffect(() => {
    const element = root.current!;
    return () => places.returnFocus(element);
  }, [places]);
  useLayoutEffect(() => places.keepFocus(root.current!));
  return <section {...rest} ref={attach} />;
}

function Viewport({ places, children, ...rest }: ComponentProps<"div"> & { places: PanelPlaces }) {
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => places.attach(frame.current!, content.current!), [places]);
  return (
    <div {...rest} ref={frame} className="culmen-artifact-panel__viewport" tabIndex={0}>
      <div ref={content} className="culmen-artifact-panel__content">
        {children}
      </div>
    </div>
  );
}

function Actions({
  actions,
  onPress,
}: {
  actions: readonly ArtifactAction[];
  onPress: (action: string) => void;
}) {
  const { t } = useMessages(artifactPanelMessages);
  const isCollapsible = actions.length > 1;
  return (
    <div
      className="culmen-artifact-panel__actions"
      role="group"
      aria-label={t("artifactPanel.actions")}
      data-collapsible={isCollapsible ? "" : undefined}
    >
      {actions.map(({ value, label, icon, disabled }) => {
        const shared = {
          className: "culmen-artifact-panel__action",
          size: "sm",
          "aria-disabled": disabled ? "true" : undefined,
          onClick: () => {
            if (!disabled) onPress(value);
          },
        } as const;
        return icon ? (
          <IconButton key={value} {...shared} icon={icon} aria-label={label} />
        ) : (
          <Button key={value} {...shared} variant="ghost">
            {label}
          </Button>
        );
      })}
      {isCollapsible && (
        <MenuButton
          className="culmen-button culmen-icon-button culmen-artifact-panel__more"
          data-variant="ghost"
          data-size="sm"
          aria-label={t("artifactPanel.more")}
          menuLabel={t("artifactPanel.actions")}
          items={actions}
          onPick={onPress}
        >
          <span className="culmen-button__label">
            <Icon icon={moreHorizontalIcon} size="sm" decorative />
          </span>
        </MenuButton>
      )}
    </div>
  );
}

export function ArtifactPanel({
  items: given,
  value,
  defaultValue = null,
  onValueChange,
  version: givenVersion,
  defaultVersion,
  onVersionChange,
  view: givenView,
  defaultView = null,
  onViewChange,
  open: givenOpen,
  defaultOpen = true,
  onOpenChange,
  actions = [],
  onAction,
  empty,
  children,
  className,
  onFocus,
  onBlur,
  ...rest
}: ArtifactPanelProps) {
  const { t } = useMessages(artifactPanelMessages);
  const items = useKept(given);
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const olderId = `${baseId}-older`;
  const contentId = `${baseId}-content`;
  const [places] = useState(createPanelPlaces);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [ownValue, setOwnValue] = useState(defaultValue);
  const [ownView, setOwnView] = useState(defaultView);

  const open = givenOpen ?? ownOpen;
  const wanted = value ?? ownValue;
  const rowOf = (id: string | null) => items.find((item) => item.id === id);
  const ids = items.map((item) => item.id);
  const [last, setLast] = useState<Place>(() => ({
    id: placeAmong(wanted, { id: null, ids: [] }, ids),
    ids,
  }));
  const [ownVersion, setOwnVersion] = useState(
    () => defaultVersion ?? places.versionFor(rowOf(last.id)),
  );
  const id = placeAmong(wanted, last, ids);
  const row = rowOf(id);
  if (id !== last.id || !isSameList(ids, last.ids)) {
    setLast({ id, ids });
    if (id !== last.id) setOwnVersion(places.versionFor(row));
  }

  const [news, setNews] = useState<{
    of: readonly ArtifactRow[];
    found: ArtifactNews[];
    count: number;
  }>({
    count: 0,
    of: items,
    found: [],
  });
  const found = open ? artifactNews(news.of, items) : [];
  if (news.of !== items || (!open && news.found.length > 0))
    setNews(
      open && found.length === 0
        ? { ...news, of: items }
        : { of: items, found, count: news.count + 1 },
    );

  const newest = (row && newestVersion(row)?.version) ?? null;
  const chosen = givenVersion ?? ownVersion;
  const version = row?.versions.some((entry) => entry.version === chosen) ? chosen : newest;
  const views = row?.views ?? [];
  const wantedView = givenView ?? ownView;
  const view = (views.find((entry) => entry.value === wantedView) ?? views[0])?.value ?? null;
  const shown: ArtifactShown | undefined = id === null ? undefined : { id, version, view };
  const status = row?.versions.find((entry) => entry.version === version)?.status ?? "done";
  const isOlder = version !== newest;

  const showVersion = (next: number, details: ArtifactPanelChange) => {
    onVersionChange?.(next, details);
    if (!details.canceled) setOwnVersion(next);
  };
  const showArtifact = (next: string | null, details: ArtifactPanelChange) => {
    const opened = places.versionFor(rowOf(next));
    onValueChange?.(next, details);
    if (details.canceled) return;
    setOwnValue(next);
    if (opened !== version)
      onVersionChange?.(
        opened,
        createChange("artifact-change", { source: details.source, event: details.event }),
      );
  };
  const showView = (next: string, details: ArtifactPanelChange) => {
    onViewChange?.(next, details);
    if (!details.canceled) setOwnView(next);
  };
  const step = (by: 1 | -1, event: MouseEvent) => {
    const next = row && versionBeside(row, version, by);
    if (next !== undefined)
      showVersion(next, changeFrom(by === 1 ? "next-press" : "previous-press", event.nativeEvent));
  };
  const act = (action: string) => {
    if (shown) onAction?.(action, shown);
  };

  useLayoutEffect(() => {
    if (places.hasLeft(wanted, ids))
      queueMicrotask(() => flushSync(() => showArtifact(id, createChange("item-removed"))));
    if (!shown || !row) return;
    const next = places.show(row, shown, newest);
    if (next !== null)
      queueMicrotask(() => flushSync(() => showVersion(next, createChange("version-added"))));
  });

  const kindOf = ({ kind }: ArtifactRow) =>
    isArtifactKind(kind) ? t(`artifactPanel.${kind}`) : kind;
  const stateOf = (entry: ArtifactVersionRow | undefined) =>
    entry?.status && entry.status !== "done" ? t(`artifactPanel.${entry.status}`) : undefined;
  const announcement = () => {
    const [only] = news.found;
    if (!only) return "";
    const { title, status: result, version: number, versions } = only;
    if (news.found.length > 1) return t("artifactPanel.severalNew", { count: news.found.length });
    if (versions > 1)
      return t(result === "done" ? "artifactPanel.versionReady" : "artifactPanel.versionFailed", {
        title,
        version: number,
      });
    return t(result === "done" ? "artifactPanel.isReady" : "artifactPanel.isFailed", { title });
  };

  const moveView = (event: KeyboardEvent<HTMLDivElement>) => {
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
    const index = move(
      views.findIndex((entry) => entry.value === view),
      views.length,
    );
    const details = changeFrom("item-press", event.nativeEvent);
    const next = views[index]!.value;
    if (next !== view) showView(next, details);
    if (!details.canceled) event.currentTarget.querySelectorAll("button")[index]?.focus();
  };

  if (!open) return null;
  const hasViews = views.length > 1;
  const tabId = (index: number) => `${baseId}-view-${index}`;
  return (
    <Section
      aria-labelledby={titleId}
      {...rest}
      places={places}
      className={classes("culmen-artifact-panel", className)}
      onFocus={(event) => {
        places.focusIn(event.currentTarget, event.target, event.relatedTarget);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        places.focusOut(event.currentTarget, event.relatedTarget);
        onBlur?.(event);
      }}
    >
      <header className="culmen-artifact-panel__header">
        <div className="culmen-artifact-panel__bar">
          <h2 className="culmen-artifact-panel__heading">
            {row && items.length > 1 ? (
              <MenuButton
                className="culmen-artifact-panel__switch"
                menuLabel={t("artifactPanel.label")}
                items={items.map((entry) => ({
                  value: entry.id,
                  label: entry.title,
                  description: joined(kindOf(entry), stateOf(newestVersion(entry))),
                }))}
                value={id}
                onPick={(next, origin) => {
                  if (next !== id) showArtifact(next, createChange("item-press", origin));
                }}
              >
                <span className="culmen-artifact-panel__title" id={titleId}>
                  {row.title}
                </span>
                <span className="culmen-artifact-panel__position">
                  {t("artifactPanel.position", {
                    position: ids.indexOf(row.id) + 1,
                    total: ids.length,
                  })}
                </span>
                <Icon icon={chevronsUpDownIcon} size="sm" decorative />
              </MenuButton>
            ) : (
              <span className="culmen-artifact-panel__title" id={titleId}>
                {row?.title ?? t("artifactPanel.label")}
              </span>
            )}
          </h2>
          {row && actions.length > 0 && <Actions actions={actions} onPress={act} />}
          <IconButton
            className="culmen-artifact-panel__close"
            icon={closeIcon}
            size="sm"
            aria-label={t("artifactPanel.close")}
            onClick={(event) => {
              const details = changeFrom("close-press", event.nativeEvent);
              onOpenChange?.(false, details);
              if (!details.canceled) setOwnOpen(false);
            }}
          />
        </div>
        {row && (
          <div className="culmen-artifact-panel__meta">
            <span className="culmen-artifact-panel__kind">{kindOf(row)}</span>
            {status !== "done" && (
              <span className="culmen-artifact-panel__status" data-status={status}>
                {t(status === "failed" ? "artifactPanel.failed" : "artifactPanel.running")}
              </span>
            )}
            {version !== null && row.versions.length <= 1 && (
              <span className="culmen-artifact-panel__version">
                {t("artifactPanel.version", { version })}
              </span>
            )}
            {version !== null && row.versions.length > 1 && (
              <div
                className="culmen-artifact-panel__versions"
                role="group"
                aria-label={t("artifactPanel.versions")}
              >
                <IconButton
                  className="culmen-artifact-panel__step"
                  icon={chevronLeftIcon}
                  size="sm"
                  aria-label={t("artifactPanel.previous")}
                  aria-disabled={versionBeside(row, version, -1) === undefined ? "true" : undefined}
                  onClick={(event) => step(-1, event)}
                />
                <MenuButton
                  className="culmen-button culmen-artifact-panel__version"
                  data-variant="ghost"
                  data-size="sm"
                  aria-describedby={isOlder ? olderId : undefined}
                  menuLabel={t("artifactPanel.versions")}
                  items={orderedVersions(row)
                    .toReversed()
                    .map((entry) => ({
                      value: String(entry.version),
                      label: t("artifactPanel.version", { version: entry.version }),
                      description: joined(
                        entry.version === newest ? t("artifactPanel.newest") : undefined,
                        stateOf(entry),
                        entry.note,
                      ),
                    }))}
                  value={String(version)}
                  onPick={(next, origin) => {
                    if (Number(next) !== version)
                      showVersion(Number(next), createChange("item-press", origin));
                  }}
                >
                  <span className="culmen-button__label">
                    {t("artifactPanel.version", { version })}
                  </span>
                  <Icon
                    className="culmen-button__icon"
                    icon={chevronDownIcon}
                    size="sm"
                    decorative
                  />
                </MenuButton>
                <IconButton
                  className="culmen-artifact-panel__step"
                  icon={chevronRightIcon}
                  size="sm"
                  aria-label={t("artifactPanel.next")}
                  aria-disabled={versionBeside(row, version, 1) === undefined ? "true" : undefined}
                  onClick={(event) => step(1, event)}
                />
              </div>
            )}
            {hasViews && (
              <div
                className="culmen-tabs culmen-artifact-panel__views"
                data-orientation="horizontal"
              >
                <div
                  className="culmen-tabs__list"
                  role="tablist"
                  aria-label={t("artifactPanel.views")}
                  onKeyDown={moveView}
                >
                  {views.map((entry, index) => {
                    const isSelected = entry.value === view;
                    return (
                      <button
                        key={entry.value}
                        className="culmen-tabs__tab"
                        type="button"
                        role="tab"
                        id={tabId(index)}
                        aria-selected={isSelected}
                        aria-controls={isSelected ? contentId : undefined}
                        tabIndex={isSelected ? 0 : -1}
                        data-selected={isSelected ? "" : undefined}
                        onClick={(event) => {
                          if (!isSelected)
                            showView(entry.value, changeFrom("item-press", event.nativeEvent));
                        }}
                      >
                        {entry.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </header>
      {row && shown ? (
        <Viewport
          places={places}
          id={contentId}
          role={hasViews ? "tabpanel" : "group"}
          aria-labelledby={
            hasViews ? tabId(views.findIndex((entry) => entry.value === view)) : titleId
          }
          aria-busy={status === "running" ? "true" : undefined}
        >
          {typeof children === "function" ? (
            <Fragment key={artifactKey(shown)}>{children(shown)}</Fragment>
          ) : (
            children
          )}
        </Viewport>
      ) : (
        <p className="culmen-artifact-panel__empty" tabIndex={-1}>
          {empty ?? t("artifactPanel.empty")}
        </p>
      )}
      {row && status === "failed" && (
        <p className="culmen-artifact-panel__problem">{t("artifactPanel.problem")}</p>
      )}
      {isOlder && (
        <div className="culmen-artifact-panel__older">
          <span className="culmen-artifact-panel__older-text" id={olderId}>
            {t("artifactPanel.older", { version: version!, newest: newest! })}
          </span>
          <Button
            className="culmen-artifact-panel__show-newest"
            variant="outline"
            size="sm"
            onClick={(event) => showVersion(newest!, changeFrom("newest-press", event.nativeEvent))}
          >
            {t("artifactPanel.showNewest")}
          </Button>
        </div>
      )}
      <LiveRegion>
        {news.found.length > 0 && <span key={news.count}>{announcement()}</span>}
      </LiveRegion>
    </Section>
  );
}
