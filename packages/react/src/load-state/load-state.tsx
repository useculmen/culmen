"use client";

import { loadView, loadStateMessages, announce, dateFormat, loaderDelay } from "@culmen/core";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import * as Alert from "../alert/alert.tsx";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { WholeEmpty as Empty } from "../empty/empty.tsx";
import { useHydrated } from "../hydrated.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { Spinner } from "../spinner/spinner.tsx";
import type { LoadStateProps } from "./types.ts";

const lastLoaded = (at: Date, locale: string | undefined) => {
  const isToday = at.toDateString() === new Date().toDateString();
  return dateFormat(
    locale,
    isToday ? { timeStyle: "short" } : { dateStyle: "medium", timeStyle: "short" },
  ).format(at);
};

export function LoadState({
  status,
  empty,
  filtered,
  label,
  emptyState,
  placeholder,
  onRetry,
  onClear,
  loadedAt,
  headingLevel = 3,
  children,
  className,
  ref,
  ...rest
}: LoadStateProps) {
  const { t, locale } = useMessages(loadStateMessages);
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const view = loadView({ status, empty, filtered });
  const hasContent = view === "content" || view === "updating" || view === "stale";

  const [isSlow, setSlow] = useState(false);
  useEffect(() => {
    if (view !== "updating") return;
    const timer = setTimeout(() => setSlow(true), loaderDelay);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [view]);

  const say = useEffectEvent((shown: typeof view) => {
    const text =
      shown === "failed"
        ? t("loadState.failed", { name: label })
        : shown === "stale"
          ? t("loadState.stale", { name: label })
          : shown === "no-match"
            ? t("loadState.noMatch")
            : undefined;
    if (text === undefined) return undefined;
    return announce(text, {
      from: root.current!,
      topic: root.current,
      priority: shown === "failed" ? "now" : "whenever",
      level: "brief",
    });
  });
  useEffect(() => say(view), [view]);

  const isInBrowser = useHydrated();
  let loaded: string | undefined;
  if (isInBrowser && loadedAt && !Number.isNaN(loadedAt.getTime()))
    loaded = t("loadState.loadedAt", { time: lastLoaded(loadedAt, locale) });

  const leave = (act: (() => void) | undefined) => {
    root.current!.focus({ preventScroll: true });
    act?.();
  };

  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-load-state", className)}
      role="region"
      aria-label={label}
      aria-busy={view === "placeholder" ? true : undefined}
      tabIndex={-1}
      data-view={view}
    >
      {view === "stale" && (
        <Alert.Root variant="warning" className="culmen-load-state__stale">
          <Alert.Title>{t("loadState.stale", { name: label })}</Alert.Title>
          {loaded && <Alert.Description>{loaded}</Alert.Description>}
          {onRetry && (
            <Alert.Actions>
              <Button variant="outline" size="sm" onClick={() => leave(onRetry)}>
                {t("loadState.retry")}
              </Button>
            </Alert.Actions>
          )}
        </Alert.Root>
      )}
      {view === "placeholder" &&
        (placeholder ?? (
          <Spinner
            className="culmen-load-state__placeholder"
            label={t("loadState.loading", { name: label })}
          />
        ))}
      {view === "failed" && (
        <Empty
          className="culmen-load-state__failed"
          title={t("loadState.failed", { name: label })}
          headingLevel={headingLevel}
          actions={
            onRetry && <Button onClick={() => leave(onRetry)}>{t("loadState.retry")}</Button>
          }
        />
      )}
      {view === "no-match" && (
        <Empty
          className="culmen-load-state__no-match"
          title={t("loadState.noMatch")}
          headingLevel={headingLevel}
          actions={
            onClear && (
              <Button variant="outline" onClick={() => leave(onClear)}>
                {t("loadState.clear")}
              </Button>
            )
          }
        />
      )}
      {view === "empty" && emptyState}
      {hasContent && <div className="culmen-load-state__content">{children}</div>}
      {isSlow && view === "updating" && (
        <p className="culmen-load-state__updating">{t("loadState.updating")}</p>
      )}
    </div>
  );
}
