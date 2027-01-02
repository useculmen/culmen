"use client";

import { announce, safeUrl } from "@culmen/core";
import {
  createJobList,
  describeEnded,
  describeSummary,
  isActiveJob,
  jobAmount,
  jobCounts,
  jobIcons,
  jobProgress,
  jobTexts,
  jobWord,
  type Job,
  type JobList,
  type JobSummary,
} from "@culmen/core/engines/jobs";
import { closeIcon, queueIcon } from "@culmen/icons";
import {
  memo,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithRef,
  type FocusEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useFocusReturn } from "../focus-return.ts";
import { Heading } from "../heading/heading.tsx";
import type { HeadingLevel } from "../heading/types.ts";
import { useHint } from "../icon-button/hint.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { Content, Root as Popover, Trigger } from "../popover/popover.tsx";
import { Indicator, Root as Progress, Track } from "../progress/progress.tsx";
import { mergeRefs } from "../refs.ts";
import { Time } from "../time/time.tsx";
import { useKeptCallback } from "../use-kept.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import type { JobSourceProps, JobTrayListProps, JobTrayProps } from "./types.ts";

const none: readonly Job[] = [];
const noSummary: JobSummary = { running: 0, failed: 0, unseen: 0 };

interface Source {
  list: JobList;
  isOwn: boolean;
  canDismiss: boolean;
  canClear: boolean;
  onDismiss: (id: string) => void;
  onClear: () => void;
}

const createOwnList = (
  jobs: readonly Job[],
  onCancel: (id: string) => void,
  onRetry: (id: string) => void,
) => {
  const own = createJobList({ onCancel, onRetry });
  own.follow(jobs);
  return own;
};

function useSource(
  root: RefObject<HTMLElement | null>,
  {
    list: given,
    jobs = none,
    onCancel,
    onRetry,
    onDismiss,
    onClear,
    operator,
    actionNoun,
  }: JobSourceProps,
): Source {
  const { t } = useMessages(jobTexts);
  const cancel = useKeptCallback((id: string) => onCancel?.(id));
  const retry = useKeptCallback((id: string) => onRetry?.(id));
  const [own] = useState(() => createOwnList(jobs, cancel, retry));
  const list = given ?? own;
  const say = useEffectEvent((ended: readonly Job[]) => {
    announce(describeEnded(ended, t), {
      priority: "next",
      ...(root.current && { from: root.current }),
    });
  });
  useLayoutEffect(() => own.follow(jobs), [own, jobs]);
  useEffect(() => {
    const stops = [list.guard(), list.tell((ended) => say(ended))];
    return () => {
      for (const stop of stops) stop();
    };
  }, [list]);
  useEffect(
    () => operator && list.offer(operator, { ...(actionNoun && { noun: actionNoun }) }),
    [list, operator, actionNoun],
  );
  const dismiss = useKeptCallback((id: string) => {
    list.dismiss(id);
    onDismiss?.(id);
  });
  return {
    list,
    isOwn: list === own,
    canDismiss: list !== own || onDismiss !== undefined,
    canClear: list !== own || onClear !== undefined,
    onDismiss: dismiss,
    onClear: () => {
      list.clearFinished();
      onClear?.();
    },
  };
}

const jobReader = (list: JobList, id: string) => {
  let last: Job | undefined;
  return () => {
    last = list.read().find((job) => job.id === id) ?? last;
    return last!;
  };
};

function useJob(list: JobList, id: string): Job {
  const read = useMemo(() => jobReader(list, id), [list, id]);
  return useSyncExternalStore(list.subscribe, read, read);
}

const Row = memo(function Row({
  list,
  id,
  canDismiss,
  onDismiss,
}: {
  list: JobList;
  id: string;
  canDismiss: boolean;
  onDismiss: (id: string) => void;
}) {
  const { t, locale } = useMessages(jobTexts);
  const job = useJob(list, id);
  const {
    title,
    description,
    status,
    by,
    endedAt,
    error,
    canCancel,
    isCanceling,
    canRetry,
    result,
  } = job;
  const isActive = isActiveJob(job);
  const progress = jobProgress(job);
  const amount = jobAmount(job, t, locale);
  const word = jobWord(job, t);
  const href = safeUrl(result?.href);
  return (
    <li className="culmen-job-tray__item" data-status={status}>
      <Icon className="culmen-job-tray__icon" icon={jobIcons[status]} size="sm" decorative />
      <div className="culmen-job-tray__content">
        <span className="culmen-job-tray__name">{title}</span>
        {description && <span className="culmen-job-tray__description">{description}</span>}
        {isActive && (progress !== null || status === "running") && (
          <Progress
            className="culmen-job-tray__progress"
            aria-label={title}
            aria-valuetext={amount}
            value={progress === null ? null : progress * 100}
          >
            <Track>
              <Indicator />
            </Track>
          </Progress>
        )}
        {(word || amount || by?.name || !isActive) && (
          <span className="culmen-job-tray__meta">
            {word && <span className="culmen-job-tray__status">{word}</span>}
            {amount && <span className="culmen-job-tray__amount">{amount}</span>}
            {by?.name && <span className="culmen-job-tray__by">{by.name}</span>}
            {endedAt !== undefined && (
              <Time className="culmen-job-tray__time" value={endedAt} format="relative" />
            )}
          </span>
        )}
        {status === "failed" && error && <span className="culmen-job-tray__problem">{error}</span>}
        {(canRetry || result) && (
          <div className="culmen-job-tray__actions">
            {canRetry && (
              <Button
                className="culmen-job-tray__retry"
                variant="outline"
                size="sm"
                aria-label={t("jobTray.retryJob", { title })}
                onKeyDown={ignoreHeldEnter}
                onClick={() => list.retry(id)}
              >
                {t("jobTray.retry")}
              </Button>
            )}
            {result &&
              (href ? (
                <a
                  className="culmen-link culmen-job-tray__result"
                  data-tone="accent"
                  data-underline="always"
                  href={href}
                  download={result.download}
                >
                  {result.label}
                </a>
              ) : (
                <span className="culmen-job-tray__result">{result.label}</span>
              ))}
          </div>
        )}
      </div>
      {isActive && (canCancel || isCanceling) && (
        <Button
          className="culmen-job-tray__cancel"
          variant="ghost"
          size="sm"
          aria-label={t("jobTray.cancelJob", { title })}
          aria-disabled={isCanceling ? true : undefined}
          onClick={() => list.cancel(id)}
        >
          {t("jobTray.cancel")}
        </Button>
      )}
      {!isActive && canDismiss && (
        <IconButton
          className="culmen-job-tray__dismiss"
          icon={closeIcon}
          size="sm"
          tooltip={t("jobTray.dismiss")}
          aria-label={t("jobTray.dismissJob", { title })}
          onKeyDown={ignoreHeldEnter}
          onClick={(event) => {
            if (event.detail <= 1) onDismiss(id);
          }}
        />
      )}
    </li>
  );
});

const controls = "button, a[href]";

const createRowFocus = () => {
  let section: HTMLElement | undefined;
  const rowsNow = () => [...(section?.querySelector(".culmen-job-tray__list")?.children ?? [])];
  let ids: readonly string[] = [];
  let focused = { id: "", index: 0 };
  return {
    follow: (next: readonly string[]) => {
      ids = next;
    },
    enter: ({ currentTarget, target }: FocusEvent<HTMLElement>) => {
      section = currentTarget;
      const index = rowsNow().findIndex((row) => row.contains(target));
      focused = { id: ids[index] ?? "", index };
    },
    nearest: {
      get current(): HTMLElement | null {
        const all = rowsNow();
        const at = ids.indexOf(focused.id);
        const start = at === -1 ? focused.index : at;
        const near = focused.id ? [...all.slice(start), ...all.slice(0, start).toReversed()] : [];
        const next = near.flatMap((row) => row.querySelector<HTMLElement>(controls) ?? [])[0];
        return next ?? section?.querySelector<HTMLElement>(".culmen-job-tray__title") ?? null;
      },
    },
  };
};

const readKeys = (jobs: readonly Job[]) =>
  JSON.stringify(jobs.map((job) => [job.id, isActiveJob(job)]));

interface PanelProps extends Omit<ComponentPropsWithRef<"section">, "children" | "title"> {
  source: Source;
  title: string;
  titleId: string;
  empty: ReactNode;
  headingLevel: HeadingLevel | undefined;
  isOpen: boolean;
}

function Panel({
  source: { list, isOwn, canDismiss, canClear, onDismiss, onClear },
  title,
  titleId,
  empty,
  headingLevel = 2,
  isOpen,
  className,
  ref,
  onFocus,
  onBlur,
  ...rest
}: PanelProps) {
  const { t } = useMessages(jobTexts);
  const read = () => readKeys(list.read());
  const keys = useSyncExternalStore(list.subscribe, read, () => (isOwn ? read() : "[]"));
  const rows = useMemo(() => JSON.parse(keys) as [id: string, isActive: boolean][], [keys]);
  const root = useRef<HTMLElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const [focus] = useState(createRowFocus);
  useLayoutEffect(() => focus.follow(rows.map(([id]) => id)), [focus, rows]);
  const { enter, leave } = useFocusReturn(root, keys, focus.nearest);
  const seen = useSyncExternalStore(
    list.subscribe,
    () => list.summary().unseen,
    () => 0,
  );
  useEffect(() => {
    if (isOpen && seen > 0) list.markSeen();
  }, [list, isOpen, seen]);
  return (
    <section
      {...rest}
      ref={attach}
      className={classes("culmen-job-tray", className)}
      onFocus={(event: FocusEvent<HTMLElement>) => {
        onFocus?.(event);
        focus.enter(event);
        enter(event);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        leave();
      }}
    >
      <div className="culmen-job-tray__header">
        <Heading
          className="culmen-job-tray__title"
          id={titleId}
          level={headingLevel}
          size="sm"
          tabIndex={-1}
        >
          {title}
        </Heading>
        {canClear && rows.some(([, isActive]) => !isActive) && (
          <Button className="culmen-job-tray__clear" variant="ghost" size="sm" onClick={onClear}>
            {t("jobTray.clear")}
          </Button>
        )}
      </div>
      {rows.length > 0 ? (
        <ul className="culmen-job-tray__list" role="list">
          {rows.map(([id]) => (
            <Row key={id} list={list} id={id} canDismiss={canDismiss} onDismiss={onDismiss} />
          ))}
        </ul>
      ) : (
        <p className="culmen-job-tray__empty">{empty ?? t("jobTray.empty")}</p>
      )}
    </section>
  );
}

export function List({
  list,
  jobs,
  onCancel,
  onRetry,
  onDismiss,
  onClear,
  label,
  empty,
  headingLevel,
  operator,
  actionNoun,
  ref,
  ...rest
}: JobTrayListProps) {
  const { t } = useMessages(jobTexts);
  const root = useRef<HTMLElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const titleId = useId();
  const source = useSource(root, {
    list,
    jobs,
    onCancel,
    onRetry,
    onDismiss,
    onClear,
    operator,
    actionNoun,
  });
  return (
    <Panel
      aria-labelledby={titleId}
      {...rest}
      ref={attach}
      source={source}
      title={label ?? t("jobTray.title")}
      titleId={titleId}
      empty={empty}
      headingLevel={headingLevel}
      isOpen
    />
  );
}

export function Tray({
  list: given,
  jobs,
  onCancel,
  onRetry,
  onDismiss,
  onClear,
  label,
  empty,
  headingLevel,
  operator,
  actionNoun,
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  ref,
  ...rest
}: JobTrayProps) {
  const { t, locale } = useMessages(jobTexts);
  const titleId = useId();
  const [own, setOwn] = useState(defaultOpen);
  const isOpen = open ?? own;
  const title = label ?? t("jobTray.title");
  const { anchor, tip } = useHint<HTMLButtonElement>(isOpen ? undefined : title);
  const attach = useMemo(() => mergeRefs<HTMLButtonElement>(anchor, ref), [anchor, ref]);
  const source = useSource(anchor, {
    list: given,
    jobs,
    onCancel,
    onRetry,
    onDismiss,
    onClear,
    operator,
    actionNoun,
  });
  const { list, isOwn } = source;
  const summary = useSyncExternalStore(list.subscribe, list.summary, () =>
    isOwn ? list.summary() : noSummary,
  );
  const counts = jobCounts(summary);
  return (
    <Popover
      open={isOpen}
      onOpenChange={(next, details) => {
        onOpenChange?.(next, details);
        if (!details.canceled) setOwn(next);
      }}
    >
      <Trigger
        variant="ghost"
        size="sm"
        {...rest}
        ref={attach}
        className={classes("culmen-job-tray__trigger", className)}
      >
        <span className="culmen-button__label">
          <VisuallyHidden>{describeSummary(summary, title, t, locale)}</VisuallyHidden>
          {counts.length > 0 ? (
            counts.map(({ status, count }) => (
              <span
                key={status}
                className="culmen-job-tray__count"
                data-status={status}
                aria-hidden="true"
              >
                <Icon
                  className="culmen-job-tray__icon"
                  icon={jobIcons[status]}
                  size="sm"
                  decorative
                />
                {count}
              </span>
            ))
          ) : (
            <Icon icon={queueIcon} size="sm" decorative />
          )}
        </span>
      </Trigger>
      {tip}
      <Content className="culmen-job-tray__popover" align="end" aria-labelledby={titleId}>
        <Panel
          source={source}
          title={title}
          titleId={titleId}
          empty={empty}
          headingLevel={headingLevel}
          isOpen={isOpen}
        />
      </Content>
    </Popover>
  );
}
