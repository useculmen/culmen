import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  flush,
  For,
  merge,
  omit,
  Show,
  untrack,
} from "solid-js";
import {
  announce,
  changeHistoryMessages,
  keepEqual,
  type ChangeDetails,
  type LoadStatus,
  type SpecProps,
} from "@culmen/core";
import type { Operator } from "@culmen/core/engines/bridge";
import type { Field } from "@culmen/core/engines/form";
import {
  historyActions,
  historySections,
  isOldestFirst,
  restorableEntries,
  restoredText,
  restorePreview,
  settleRestore,
  type HistoryEntry,
  type RestoreAnswer,
} from "@culmen/core/engines/history";
import type spec from "@culmen/core/specs/change-history";
import { Button } from "../button/button.tsx";
import { callHandler, changeFrom } from "../change.ts";
import { createFocusReturn } from "../focus-return.ts";
import { Heading } from "../heading/heading.tsx";
import { LoadState, type LoadStateProps } from "../load-state/load-state.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Entry } from "./entry.tsx";
import type { RestoreDialog } from "./restore-dialog.tsx";

type ChangeHistorySpecProps = SpecProps<typeof spec>;

export type ChangeHistoryGrouping = NonNullable<ChangeHistorySpecProps["groupBy"]>;

export interface ChangeHistoryProps
  extends
    ChangeHistorySpecProps,
    Omit<
      LoadStateProps,
      "status" | "empty" | "filtered" | "emptyState" | "placeholder" | "onClear" | "children"
    > {
  entries: readonly HistoryEntry[];
  fields?: readonly Field[] | undefined;
  timeZone?: string | undefined;
  status?: LoadStatus | undefined;
  hasMore?: boolean | undefined;
  onLoadMore?: (() => void) | undefined;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (expanded: readonly string[], details: ChangeDetails<"trigger-press">) => void;
  onRestore?: ((id: string, details: ChangeDetails<"restore-press">) => RestoreAnswer) | undefined;
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
}

const timeFormats = { day: "time", month: "date-time", none: "date-time" } as const;

const nobody: ReadonlySet<string> = new Set();

export function ChangeHistory(props: ChangeHistoryProps) {
  const { t, locale } = useMessages(changeHistoryMessages);
  const prefix = createUniqueId();
  const merged = merge(props, {
    get groupBy() {
      return props.groupBy ?? "day";
    },
    get timeZone() {
      return props.timeZone ?? "UTC";
    },
    get headingLevel() {
      return props.headingLevel ?? 3;
    },
  });
  const root = { current: undefined as unknown as HTMLDivElement };
  const attached = merge(props, {
    get ref() {
      return [props.ref, (element: HTMLDivElement) => (root.current = element)];
    },
  });
  const rest = omit(
    attached,
    "entries",
    "fields",
    "groupBy",
    "timeZone",
    "status",
    "hasMore",
    "onLoadMore",
    "expanded",
    "defaultExpanded",
    "onExpandedChange",
    "onRestore",
    "operator",
    "actionNoun",
    "headingLevel",
    "class",
  );
  const [ownExpanded, setOwnExpanded] = createSignal<readonly string[]>(
    untrack(() => props.defaultExpanded ?? []),
  );
  const [asked, setAsked] = createSignal("");
  const [isAsking, setAsking] = createSignal(false);
  const [busy, setBusy] = createSignal<readonly string[]>([]);
  const [problems, setProblems] = createSignal<Readonly<Record<string, string | undefined>>>({});
  const [loaded, setLoaded] = createSignal<{ Dialog: typeof RestoreDialog }>();
  let place: HTMLElement | undefined;
  let isLoading = false;

  const entries = createMemo<readonly HistoryEntry[]>((last) =>
    keepEqual(last, [...props.entries]),
  );
  const sections = createMemo(() =>
    historySections(entries(), {
      groupBy: merged.groupBy,
      timeZone: merged.timeZone,
      locale: locale(),
    }),
  );
  const restorable = createMemo(() =>
    props.onRestore ? restorableEntries(entries(), props.fields) : nobody,
  );
  const preview = createMemo<ReturnType<typeof restorePreview>>((last) =>
    last && !isAsking() ? last : restorePreview(entries(), asked(), props.fields),
  );
  const expanded = () => props.expanded ?? ownExpanded();
  const hasEarlier = () => props.hasMore === true && props.onLoadMore !== undefined;
  const isEarlierFirst = createMemo(() => isOldestFirst(entries()));

  const restoreButton = () =>
    [...root.current.querySelectorAll<HTMLElement>("[data-entry]")]
      .find((row) => row.dataset["entry"] === asked())
      ?.querySelector<HTMLElement>(".culmen-change-history__restore");
  const near = () => {
    if (!place?.isConnected) return root.current;
    place.tabIndex = -1;
    return place;
  };
  const focus = createFocusReturn(
    () => root.current,
    () => [sections(), restorable(), hasEarlier()],
    near,
  );

  createEffect(
    () => ({ operator: props.operator, noun: props.actionNoun, label: props.label }),
    ({ operator, noun, label }) =>
      operator?.offer(
        historyActions(
          label,
          () => ({
            entries: entries(),
            fields: props.fields,
            locale: locale(),
            timeZone: merged.timeZone,
          }),
          noun,
        ),
      ),
  );

  const report = (id: string, problem: string | undefined) =>
    setProblems((all) => ({ ...all, [id]: problem }));

  const fail = (id: string, reason = t("changeHistory.failed")) => {
    report(id, reason);
    announce(reason, { from: root.current, topic: root.current, priority: "now", level: "quiet" });
  };

  const load = () => {
    if (isLoading) return;
    isLoading = true;
    import("./restore-dialog.tsx").then(
      ({ RestoreDialog: Dialog }) => setLoaded({ Dialog }),
      () => {
        isLoading = false;
        if (!isAsking()) return;
        setAsking(false);
        fail(asked());
      },
    );
  };

  const ask = (id: string) => {
    load();
    setAsked(id);
    setAsking(true);
  };

  const restore = async (event: MouseEvent) => {
    const id = asked();
    if (!isAsking() || busy().includes(id)) return;
    const details = changeFrom("restore-press", event);
    const { onRestore } = props;
    setAsking(false);
    setBusy((all) => [...all, id]);
    report(id, undefined);
    flush();
    const outcome = await settleRestore(() => onRestore?.(id, details));
    setBusy((all) => all.filter((one) => one !== id));
    if (details.canceled || !root.current.isConnected) return;
    if (outcome.status === "failed") fail(id, outcome.error);
    else
      announce(t("changeHistory.restored"), {
        from: root.current,
        topic: root.current,
        priority: "next",
        level: "quiet",
      });
  };

  const toggle = (id: string, event: MouseEvent) => {
    const next = expanded().includes(id)
      ? expanded().filter((one) => one !== id)
      : [...expanded(), id];
    const details = changeFrom("trigger-press", event);
    props.onExpandedChange?.(next, details);
    if (!details.canceled) setOwnExpanded(next);
  };

  const Earlier = () => (
    <Button
      class="culmen-change-history__load-more"
      variant="outline"
      size="sm"
      loading={props.status === "running"}
      onClick={() => props.onLoadMore?.()}
    >
      {t("changeHistory.earlier")}
    </Button>
  );

  return (
    <LoadState
      {...rest}
      class={["culmen-change-history", props.class]}
      status={props.status ?? "done"}
      empty={entries().length === 0}
      headingLevel={merged.headingLevel}
      emptyState={<p class="culmen-change-history__empty">{t("changeHistory.empty")}</p>}
      onFocusIn={(event) => {
        if (!event.target.closest(".culmen-alert-dialog")) {
          place = event.target.closest<HTMLElement>(".culmen-change-history__entry") ?? undefined;
          focus.enter(event);
        }
        callHandler(props.onFocusIn, event);
      }}
      onFocusOut={(event) => {
        focus.leave();
        callHandler(props.onFocusOut, event);
      }}
    >
      <Show when={hasEarlier() && isEarlierFirst()}>
        <Earlier />
      </Show>
      <For each={sections()} keyed={(section) => section.key}>
        {(section) => {
          const id = () => `${prefix}-${section().key}`;
          return (
            <div class="culmen-change-history__group">
              <Show when={section().label}>
                <Heading
                  class="culmen-change-history__heading"
                  id={id()}
                  level={merged.headingLevel}
                  size="sm"
                >
                  <time datetime={section().dateTime}>{section().label}</time>
                </Heading>
              </Show>
              <ol
                class="culmen-change-history__entries"
                role="list"
                aria-labelledby={section().label ? id() : undefined}
              >
                <For each={section().rows} keyed={(row) => row.event.id}>
                  {(row) => {
                    const entryId = () => row().event.id;
                    return (
                      <Entry
                        row={row()}
                        fields={props.fields}
                        timeZone={merged.timeZone}
                        timeFormat={timeFormats[merged.groupBy]}
                        locale={locale()}
                        t={t}
                        isOpen={expanded().includes(entryId())}
                        isAsked={isAsking() && asked() === entryId()}
                        isBusy={busy().includes(entryId())}
                        canRestore={restorable().has(entryId())}
                        restored={restoredText(
                          entries(),
                          row().event,
                          merged.timeZone,
                          locale(),
                          t,
                        )}
                        problem={problems()[entryId()]}
                        onToggle={(event) => toggle(entryId(), event)}
                        onRestore={() => ask(entryId())}
                        onApproach={load}
                      />
                    );
                  }}
                </For>
              </ol>
            </div>
          );
        }}
      </For>
      <Show when={hasEarlier() && !isEarlierFirst()}>
        <Earlier />
      </Show>
      <Show when={loaded()} keyed>
        {({ Dialog }) => (
          <Dialog
            open={isAsking()}
            preview={preview()}
            fields={props.fields}
            timeZone={merged.timeZone}
            locale={locale()}
            t={t}
            onClose={() => setAsking(false)}
            onRestore={(event) => void restore(event)}
            nextFocus={() => restoreButton() ?? near()}
          />
        )}
      </Show>
    </LoadState>
  );
}
