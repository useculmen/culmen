import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  deep,
  onCleanup,
  snapshot,
  untrack,
  type Accessor,
} from "solid-js";
import {
  announce,
  createChange,
  keepEqual,
  recordListMessages,
  type ChangeDetails,
  type SpeechPriority,
} from "@culmen/core";
import {
  createRecordRuns,
  idsGone,
  rowNames,
  selectionAfter,
  type RecordRun,
  type RecordView,
} from "@culmen/core/engines/records";
import { Alert } from "../alert/alert.tsx";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { RecordListAction, RecordListTableProps } from "./record-list.tsx";

interface BulkContext<T extends object> {
  list: () => RecordListTableProps<T> | undefined;
  rows: Accessor<readonly T[]>;
  total: Accessor<number | null>;
  view: Accessor<RecordView>;
  root: () => HTMLElement;
  onEnd: () => void;
}

export function createBulk<T extends object>({
  list,
  rows,
  total,
  view,
  root,
  onEnd,
}: BulkContext<T>) {
  const { t } = useMessages(recordListMessages);
  const actions = () => list()?.actions ?? [];
  const [ownSelection, setOwnSelection] = createSignal<readonly string[]>(
    untrack(() => snapshot(list()?.defaultSelection ?? [])),
  );
  const selection = createMemo<readonly string[]>((last) =>
    keepEqual(last, deep(list()?.selection ?? ownSelection())),
  );
  const [allRows, setAllRows] = createSignal(false);
  const [run, setRun] = createSignal<RecordRun | null>(null);
  const isRunning = () => run()?.status === "running";
  const labelOf = (id: string) => actions().find((action) => action.id === id)?.label ?? id;

  const names = new Map<string, string>();
  const rememberNames = (ids: readonly string[]) => {
    const { columns = [], getRowId } = list() ?? {};
    if (!getRowId) return;
    for (const [id, name] of rowNames(rows(), columns, getRowId, ids)) names.set(id, name);
  };

  const select = (ids: readonly string[], details: ChangeDetails) =>
    untrack(() => {
      rememberNames(ids);
      list()?.onSelectionChange?.([...ids], details);
      if (!details.canceled) setOwnSelection(ids);
    });

  const goneInRun = new Set<string>();
  createEffect(
    () => {
      const ids = selection();
      const { source, rows: given, getRowId } = list() ?? {};
      if (source || !given || !getRowId || ids.length === 0) return { ids };
      return { ids, present: new Set(given.map((row) => getRowId(row))) };
    },
    ({ ids, present }, last) => {
      if (!present || !last?.present) return;
      const gone = new Set(idsGone(last.present, present));
      if (untrack(isRunning)) {
        for (const id of gone) goneInRun.add(id);
        for (const id of present) goneInRun.delete(id);
        return;
      }
      const left = ids.filter((id) => !gone.has(id));
      if (left.length < ids.length) select(left, createChange("data-change"));
    },
  );

  const say = (text: string, priority: SpeechPriority = "next") =>
    announce(text, { from: root(), topic: runs, priority, level: "quiet" });

  let started: readonly string[] = [];
  let isGone = false;
  const follow = (next: RecordRun | null) => {
    if (isGone) return;
    setRun(next);
    if (!next) return;
    const action = labelOf(next.action);
    const { done, total: count } = next;
    if (next.status === "running") {
      if (done > 0) say(t("recordList.progress", { done, total: count }), "whenever");
      return;
    }
    if (next.status === "canceled")
      say(t("recordList.actionStopped", { action, done, total: count }));
    else if (next.status === "done") say(t("recordList.actionDone", { action, count }));
    else say(t("recordList.actionFailed", { action, count: next.notChanged }));
    if (next.status !== "canceled") setAllRows(false);
    const left = selectionAfter(next, started).filter((id) => !goneInRun.has(id));
    select(left, createChange("action-end"));
    onEnd();
  };
  const runs = createRecordRuns((next) => untrack(() => follow(next)));
  onCleanup(() => {
    isGone = true;
    runs.cancel();
  });

  let pressed: HTMLElement | undefined;
  const start = (action: RecordListAction, ids: readonly string[], every: boolean) => {
    const count = total();
    started = ids;
    goneInRun.clear();
    rememberNames(ids);
    runs.start(action, ids, {
      allRows: every,
      view: view(),
      ...(count !== null && { total: count }),
    });
  };

  const refuseInRun = (details: ChangeDetails) => {
    if (untrack(isRunning) && details.reason !== "data-change") details.cancel();
    return details.canceled;
  };

  const bulkActions = (ids: Accessor<readonly string[]>, every: Accessor<boolean>) => (
    <>
      <For each={actions()} keyed={({ id }) => id}>
        {(action) => {
          const isMine = () => isRunning() && run()?.action === action().id;
          return (
            <Button
              variant="outline"
              size="sm"
              danger={action().danger ?? false}
              {...(action().icon && { startIcon: action().icon })}
              loading={isMine()}
              disabled={isRunning() && !isMine()}
              onClick={(event) => {
                pressed = event.currentTarget;
                start(action(), ids(), every());
              }}
            >
              {action().label}
            </Button>
          );
        }}
      </For>
      <Show when={isRunning()}>
        <span class="culmen-record-list__progress">
          {t("recordList.progress", { done: run()!.done, total: run()!.total })}
        </span>
        <Button variant="ghost" size="sm" onClick={() => runs.cancel()}>
          {t("recordList.cancel")}
        </Button>
      </Show>
    </>
  );

  const ended = () => {
    const last = run();
    return last?.status === "failed" || last?.status === "canceled" ? last : undefined;
  };
  const endText = (last: RecordRun) => {
    const action = labelOf(last.action);
    return last.status === "canceled"
      ? t("recordList.actionStopped", { action, done: last.done, total: last.total })
      : t("recordList.actionFailed", { action, count: last.notChanged });
  };
  const notice = () => (
    <Show when={ended()}>
      {(last) => (
        <Alert.Root
          class="culmen-record-list__notice"
          variant={last().status === "failed" ? "danger" : "neutral"}
        >
          <Alert.Title>{endText(last())}</Alert.Title>
          <Show when={last().failures.length > 0}>
            <Alert.Description>
              <ul class="culmen-record-list__failures" tabindex="0" aria-label={endText(last())}>
                <For each={last().failures} keyed={false}>
                  {(failure) => (
                    <li>
                      {t("recordList.failure", {
                        row: names.get(failure().id) ?? failure().id,
                        message: failure().message.trim() || t("recordList.rowFailed"),
                      })}
                    </li>
                  )}
                </For>
              </ul>
            </Alert.Description>
          </Show>
          <Alert.Close onClick={() => runs.dismiss()} />
        </Alert.Root>
      )}
    </Show>
  );

  return {
    run,
    isRunning,
    pressed: () => pressed,
    notice,
    bound: {
      get selectable() {
        const { actions: given, selection: ids, onSelectionChange } = list() ?? {};
        return (given ?? ids ?? onSelectionChange) !== undefined;
      },
      get selectAllRows() {
        return list()?.source === undefined;
      },
      get selection() {
        return selection();
      },
      get allRowsSelected() {
        return allRows();
      },
      get bulkActions() {
        return (list()?.actions ? bulkActions : undefined)!;
      },
      onSelectionChange: (ids: string[], details: ChangeDetails) => {
        if (!refuseInRun(details)) select(ids, details);
      },
      onAllRowsSelectedChange: (every: boolean, details: ChangeDetails) => {
        if (!refuseInRun(details)) setAllRows(every);
      },
    },
  };
}
