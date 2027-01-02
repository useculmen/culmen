import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  deep,
  For,
  merge,
  omit,
  onSettled,
  Show,
  snapshot,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { sharedConfig } from "solid-js/internal";
import { isServer, type JSX } from "@solidjs/web";
import { announce, safeUrl, type SpecProps } from "@culmen/core";
import type { Operator } from "@culmen/core/engines/bridge";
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
} from "@culmen/core/engines/jobs";
import type spec from "@culmen/core/specs/job-tray";
import { closeIcon, queueIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { createFocusReturn } from "../focus-return.ts";
import { Heading, type HeadingLevel } from "../heading/heading.tsx";
import { ignoreHeldEnter } from "../held-enter.ts";
import { createHint } from "../icon-button/hint.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createMovedFocus } from "../moved-focus.ts";
import { Popover, type PopoverRootProps, type PopoverTriggerProps } from "../popover/popover.tsx";
import { Progress } from "../progress/progress.tsx";
import { Time } from "../time/time.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

type JobTraySpecProps = SpecProps<typeof spec>;

interface JobSourceProps extends JobTraySpecProps {
  list?: JobList | undefined;
  jobs?: readonly Job[] | undefined;
  onCancel?: ((id: string) => void) | undefined;
  onRetry?: ((id: string) => void) | undefined;
  onDismiss?: ((id: string) => void) | undefined;
  onClear?: (() => void) | undefined;
  label?: string | undefined;
  empty?: JSX.Element;
  headingLevel?: HeadingLevel | undefined;
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
}

export interface JobTrayProps
  extends
    JobSourceProps,
    Pick<PopoverRootProps, "open" | "defaultOpen" | "onOpenChange">,
    Omit<PopoverTriggerProps, keyof JobSourceProps | "children"> {}

export interface JobTrayListProps
  extends
    JobSourceProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof JobSourceProps | "children"> {}

const sourceProps = [
  "list",
  "jobs",
  "onCancel",
  "onRetry",
  "onDismiss",
  "onClear",
  "label",
  "empty",
  "headingLevel",
  "operator",
  "actionNoun",
] as const satisfies readonly (keyof JobSourceProps)[];

const none: readonly Job[] = [];
const nothing = { running: 0, failed: 0, unseen: 0 } as const;

function createListSignal<T extends object>(list: Accessor<JobList>, read: (list: JobList) => T) {
  const [value, setValue] = createSignal(() => read(list()));
  createEffect(list, (current) => {
    const follow = () => void setValue(() => read(current));
    follow();
    return current.subscribe(follow);
  });
  return value;
}

function createSource(props: JobSourceProps) {
  const { t, locale } = useMessages(jobTexts);
  const own = createJobList({
    onCancel: (id) => props.onCancel?.(id),
    onRetry: (id) => props.onRetry?.(id),
  });
  untrack(() => props.list ?? own.follow(snapshot(props.jobs ?? none)));
  const list = createMemo(() => props.list ?? own);
  const [isReady, setIsReady] = createSignal(!(isServer || sharedConfig.hydrating));
  const jobs = createListSignal(list, (current) => current.read());
  const summary = createListSignal(list, (current) => current.summary());
  const isShown = () => list() === own || isReady();
  let root: HTMLElement | undefined;
  onSettled(() => void setIsReady(true));
  createEffect(list, (current) => {
    const stops = [
      current.guard(),
      current.tell((ended) =>
        announce(describeEnded(ended, t), { priority: "next", ...(root && { from: root }) }),
      ),
    ];
    return () => stops.forEach((stop) => stop());
  });
  createEffect(
    () => (list() === own ? deep(props.jobs ?? none) : undefined),
    (next) => next && own.follow(snapshot(next)),
  );
  createEffect(
    () => ({ current: list(), operator: props.operator, noun: props.actionNoun }),
    ({ current, operator, noun }) => operator && current.offer(operator, { ...(noun && { noun }) }),
  );
  return {
    t,
    locale,
    list,
    jobs: () => (isShown() ? jobs() : none),
    summary: () => (isShown() ? summary() : nothing),
    title: () => props.label ?? t("jobTray.title"),
    canDismiss: () => list() !== own || props.onDismiss !== undefined,
    canClear: () => list() !== own || props.onClear !== undefined,
    dismiss: (id: string) => {
      list().dismiss(id);
      props.onDismiss?.(id);
    },
    clear: () => {
      list().clearFinished();
      props.onClear?.();
    },
    attach: (element: HTMLElement) => {
      root = element;
    },
  };
}

const Source = createContext<ReturnType<typeof createSource>>();

const useSource = () => useContext(Source);

function Row(props: { job: Job }) {
  const { t, locale, list, canDismiss, dismiss } = useSource();
  const isActive = () => isActiveJob(props.job);
  const progress = () => jobProgress(props.job);
  const amount = () => jobAmount(props.job, t, locale());
  const word = () => jobWord(props.job, t);
  const result = () => props.job.result;
  const href = () => safeUrl(result()?.href);
  return (
    <li class="culmen-job-tray__item" data-status={props.job.status}>
      <Icon class="culmen-job-tray__icon" icon={jobIcons[props.job.status]} size="sm" decorative />
      <div class="culmen-job-tray__content">
        <span class="culmen-job-tray__name">{props.job.title}</span>
        <Show when={props.job.description}>
          <span class="culmen-job-tray__description">{props.job.description}</span>
        </Show>
        <Show when={isActive() && (progress() !== null || props.job.status === "running")}>
          <Progress.Root
            class="culmen-job-tray__progress"
            aria-label={props.job.title}
            aria-valuetext={amount()}
            value={progress() === null ? null : progress()! * 100}
          >
            <Progress.Track>
              <Progress.Indicator />
            </Progress.Track>
          </Progress.Root>
        </Show>
        <Show when={word() || amount() || props.job.by?.name || !isActive()}>
          <span class="culmen-job-tray__meta">
            <Show when={word()}>
              <span class="culmen-job-tray__status">{word()}</span>
            </Show>
            <Show when={amount()}>
              <span class="culmen-job-tray__amount">{amount()}</span>
            </Show>
            <Show when={props.job.by?.name}>
              <span class="culmen-job-tray__by">{props.job.by?.name}</span>
            </Show>
            <Show when={props.job.endedAt !== undefined}>
              <Time class="culmen-job-tray__time" value={props.job.endedAt!} format="relative" />
            </Show>
          </span>
        </Show>
        <Show when={props.job.status === "failed" && props.job.error}>
          <span class="culmen-job-tray__problem">{props.job.error}</span>
        </Show>
        <Show when={props.job.canRetry || result()}>
          <div class="culmen-job-tray__actions">
            <Show when={props.job.canRetry}>
              <Button
                class="culmen-job-tray__retry"
                variant="outline"
                size="sm"
                aria-label={t("jobTray.retryJob", { title: props.job.title })}
                onKeyDown={ignoreHeldEnter}
                onClick={() => list().retry(props.job.id)}
              >
                {t("jobTray.retry")}
              </Button>
            </Show>
            <Show when={result()}>
              <Show
                when={href()}
                fallback={<span class="culmen-job-tray__result">{result()!.label}</span>}
              >
                <a
                  class="culmen-link culmen-job-tray__result"
                  data-tone="accent"
                  data-underline="always"
                  href={href()}
                  download={result()!.download}
                >
                  {result()!.label}
                </a>
              </Show>
            </Show>
          </div>
        </Show>
      </div>
      <Show when={isActive() && (props.job.canCancel || props.job.isCanceling)}>
        <Button
          class="culmen-job-tray__cancel"
          variant="ghost"
          size="sm"
          aria-label={t("jobTray.cancelJob", { title: props.job.title })}
          aria-disabled={props.job.isCanceling ? "true" : undefined}
          onClick={() => list().cancel(props.job.id)}
        >
          {t("jobTray.cancel")}
        </Button>
      </Show>
      <Show when={!isActive() && canDismiss()}>
        <IconButton
          class="culmen-job-tray__dismiss"
          icon={closeIcon}
          size="sm"
          tooltip={t("jobTray.dismiss")}
          aria-label={t("jobTray.dismissJob", { title: props.job.title })}
          onKeyDown={ignoreHeldEnter}
          onClick={(event) => {
            if (event.detail <= 1) dismiss(props.job.id);
          }}
        />
      </Show>
    </li>
  );
}

const controls = "button, a[href]";

function Panel(props: {
  settings: JobSourceProps;
  titleId: string;
  isOpen: boolean;
  root?: Omit<JSX.HTMLAttributes<HTMLElement>, "children">;
}) {
  const { t, list, jobs, title, canClear, clear, attach } = useSource();
  const ids = createMemo(() => jobs().map(({ id }) => id));
  let section!: HTMLElement;
  let heading!: HTMLHeadingElement;
  let rows: HTMLUListElement | undefined;
  let focused = { id: "", index: 0 };

  const nearest = () => {
    const all = rows?.isConnected ? [...rows.children] : [];
    const at = ids().indexOf(focused.id);
    const start = at === -1 ? focused.index : at;
    const near = focused.id ? [...all.slice(start), ...all.slice(0, start).toReversed()] : [];
    const next = near.flatMap((row) => row.querySelector<HTMLElement>(controls) ?? [])[0];
    return next ?? heading;
  };
  const { enter, leave } = createFocusReturn(() => section, jobs, nearest);
  createMovedFocus(ids);
  createEffect(
    () => ({ current: list(), jobs: jobs(), isOpen: props.isOpen }),
    ({ current, isOpen }) => {
      if (isOpen) current.markSeen();
    },
  );

  return (
    <section
      {...props.root}
      ref={[
        props.root?.ref,
        (element: HTMLElement) => {
          section = element;
          if (props.root) attach(element);
        },
      ]}
      class={["culmen-job-tray", props.root?.class]}
      onFocusIn={(event) => {
        const index = [...(rows?.children ?? [])].findIndex((row) => row.contains(event.target));
        focused = { id: ids()[index] ?? "", index };
        enter(event);
      }}
      onFocusOut={leave}
    >
      <div class="culmen-job-tray__header">
        <Heading
          ref={heading}
          class="culmen-job-tray__title"
          id={props.titleId}
          level={props.settings.headingLevel ?? 2}
          size="sm"
          tabindex="-1"
        >
          {title()}
        </Heading>
        <Show when={canClear() && jobs().some((job) => !isActiveJob(job))}>
          <Button class="culmen-job-tray__clear" variant="ghost" size="sm" onClick={clear}>
            {t("jobTray.clear")}
          </Button>
        </Show>
      </div>
      <Show
        when={jobs().length > 0}
        fallback={
          <p class="culmen-job-tray__empty">{props.settings.empty ?? t("jobTray.empty")}</p>
        }
      >
        <ul class="culmen-job-tray__list" role="list" ref={rows}>
          <For each={jobs()} keyed={(job) => job.id}>
            {(job) => <Row job={job()} />}
          </For>
        </ul>
      </Show>
    </section>
  );
}

function List(props: JobTrayListProps) {
  const source = createSource(props);
  const titleId = createUniqueId();
  const rest = merge({ "aria-labelledby": titleId }, omit(props, ...sourceProps));
  return (
    <Source value={source}>
      <Panel settings={props} titleId={titleId} isOpen root={rest} />
    </Source>
  );
}

function Tray(props: JobTrayProps) {
  const source = createSource(props);
  const { t, locale, summary, title } = source;
  const titleId = createUniqueId();
  const rest = omit(props, ...sourceProps, "open", "defaultOpen", "onOpenChange", "class", "ref");
  const [isOpen, setIsOpen] = createSignal(untrack(() => props.defaultOpen ?? false));
  const counts = createMemo(() => jobCounts(summary()));
  const hint = createHint(() => ((props.open ?? isOpen()) ? undefined : title()));
  return (
    <Source value={source}>
      <Popover.Root
        open={props.open ?? isOpen()}
        onOpenChange={(open, details) => {
          props.onOpenChange?.(open, details);
          if (!details.canceled) setIsOpen(open);
        }}
      >
        <Popover.Trigger
          variant="ghost"
          size="sm"
          {...rest}
          ref={[props.ref, hint.ref, source.attach]}
          class={["culmen-job-tray__trigger", props.class]}
        >
          <span class="culmen-button__label">
            <VisuallyHidden>{describeSummary(summary(), title(), t, locale())}</VisuallyHidden>
            <Show
              when={counts().length > 0}
              fallback={<Icon icon={queueIcon} size="sm" decorative />}
            >
              <For each={counts()} keyed={({ status }) => status}>
                {(shown) => (
                  <span
                    class="culmen-job-tray__count"
                    data-status={shown().status}
                    aria-hidden="true"
                  >
                    <Icon
                      class="culmen-job-tray__icon"
                      icon={jobIcons[shown().status]}
                      size="sm"
                      decorative
                    />
                    {shown().count}
                  </span>
                )}
              </For>
            </Show>
          </span>
        </Popover.Trigger>
        {hint.view()}
        <Popover.Content class="culmen-job-tray__popover" align="end" aria-labelledby={titleId}>
          <Panel settings={props} titleId={titleId} isOpen={props.open ?? isOpen()} />
        </Popover.Content>
      </Popover.Root>
    </Source>
  );
}

export const JobTray = Object.assign(Tray, { List });
