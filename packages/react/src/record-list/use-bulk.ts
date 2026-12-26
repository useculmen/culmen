import {
  announce,
  createChange,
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
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { useMessages } from "../locale/locale.tsx";
import { useKept, useKeptCallback } from "../use-kept.ts";
import type { RecordListAction, RecordListTableProps } from "./types.ts";

interface BulkContext<T extends object> {
  list: RecordListTableProps<T> | undefined;
  rows: readonly T[];
  total: number | null;
  view: RecordView;
  onEnd: () => void;
}

const createRunner = () => {
  let listener: ((run: RecordRun | null) => void) | undefined;
  const runs = createRecordRuns((run) => listener?.(run));
  return {
    ...runs,
    listen: (next: typeof listener) => {
      listener = next;
      next?.(runs.state());
    },
  };
};

const noNames: ReadonlyMap<string, string> = new Map();

export function useBulk<T extends object>(
  root: RefObject<HTMLElement | null>,
  { list, rows, total, view, onEnd }: BulkContext<T>,
) {
  const { t } = useMessages(recordListMessages);
  const [ownSelection, setOwnSelection] = useState(list?.defaultSelection ?? []);
  const selection = useKept(list?.selection ?? ownSelection);
  const [allRows, setAllRows] = useState(false);
  const [run, setRun] = useState<RecordRun | null>(null);
  const [names, setNames] = useState(noNames);
  const [runner] = useState(createRunner);
  const started = useRef<readonly string[]>([]);
  const goneInRun = useRef(new Set<string>());
  const followed = useRef<RecordRun>(null);
  const isRunning = run?.status === "running";
  const labelOf = (id: string) => list?.actions?.find((action) => action.id === id)?.label ?? id;

  const rememberNames = (ids: readonly string[]) => {
    if (!list?.actions) return;
    const found = rowNames(rows, list.columns, list.getRowId, ids);
    setNames((last) => new Map([...last, ...found]));
  };

  const select = (ids: readonly string[], details: ChangeDetails) => {
    rememberNames(ids);
    list?.onSelectionChange?.([...ids], details);
    if (!details.canceled) setOwnSelection(ids);
  };

  const given = list?.source ? undefined : list?.rows;
  const before = useRef(given);
  const forgetGone = useEffectEvent((last: readonly T[], now: readonly T[]) => {
    if (!list || selection.length === 0) return;
    const idsOf = (from: readonly T[]) => new Set(from.map(list.getRowId));
    const present = idsOf(now);
    const gone = new Set(idsGone(idsOf(last), present));
    if (isRunning || (run && run !== followed.current)) {
      for (const id of gone) goneInRun.current.add(id);
      for (const id of present) goneInRun.current.delete(id);
      return;
    }
    const left = selection.filter((id) => !gone.has(id));
    if (left.length < selection.length) select(left, createChange("data-change"));
  });
  useLayoutEffect(() => {
    const last = before.current;
    before.current = given;
    if (last && given && last !== given) forgetGone(last, given);
  }, [given]);

  const say = (text: string, priority: SpeechPriority = "next") =>
    announce(text, { from: root.current!, topic: runner, priority, level: "quiet" });

  const follow = useEffectEvent((next: RecordRun) => {
    const action = labelOf(next.action);
    const { status, done, total: count } = next;
    if (status === "running") {
      if (done > 0) say(t("recordList.progress", { done, total: count }), "whenever");
      return;
    }
    if (status === "canceled") say(t("recordList.actionStopped", { action, done, total: count }));
    else if (status === "done") say(t("recordList.actionDone", { action, count }));
    else say(t("recordList.actionFailed", { action, count: next.notChanged }));
    if (status !== "canceled") setAllRows(false);
    const left = selectionAfter(next, started.current);
    select(
      left.filter((id) => !goneInRun.current.has(id)),
      createChange("action-end"),
    );
    onEnd();
  });
  useLayoutEffect(() => {
    if (!run || followed.current === run) return;
    followed.current = run;
    follow(run);
  }, [run]);
  useEffect(() => {
    runner.listen(setRun);
    return () => {
      runner.listen(undefined);
      runner.cancel();
    };
  }, [runner]);

  const start = useKeptCallback(
    (action: RecordListAction, ids: readonly string[], every: boolean) => {
      started.current = ids;
      goneInRun.current.clear();
      rememberNames(ids);
      runner.start(action, ids, {
        allRows: every,
        view,
        ...(total !== null && { total }),
      });
    },
  );
  const refuseInRun = (details: ChangeDetails) => {
    if (isRunning && details.reason !== "data-change") details.cancel();
    return details.canceled;
  };

  return {
    run,
    isRunning,
    names,
    selection,
    allRows,
    start,
    cancel: runner.cancel,
    dismiss: runner.dismiss,
    failedAction: run && labelOf(run.action),
    select: useKeptCallback((ids: string[], details: ChangeDetails) => {
      if (!refuseInRun(details)) select(ids, details);
    }),
    selectAllRows: useKeptCallback((every: boolean, details: ChangeDetails) => {
      if (!refuseInRun(details)) setAllRows(every);
    }),
  };
}
