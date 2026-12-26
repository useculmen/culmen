"use client";

import { recordListMessages } from "@culmen/core";
import type { RecordRun } from "@culmen/core/engines/records";
import * as Alert from "../alert/alert.tsx";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { RecordListAction } from "./types.ts";

interface RunActionsProps {
  actions: readonly RecordListAction[];
  ids: readonly string[];
  allRows: boolean;
  run: RecordRun | null;
  onStart: (
    action: RecordListAction,
    ids: readonly string[],
    allRows: boolean,
    pressed: HTMLElement,
  ) => void;
  onCancel: () => void;
}

export function RunActions({ actions, ids, allRows, run, onStart, onCancel }: RunActionsProps) {
  const { t } = useMessages(recordListMessages);
  const running = run?.status === "running" ? run : null;
  return (
    <>
      {actions.map((action) => (
        <Button
          key={action.id}
          variant="outline"
          size="sm"
          danger={action.danger ?? false}
          {...(action.icon && { startIcon: action.icon })}
          loading={running?.action === action.id}
          disabled={running !== null && running.action !== action.id}
          onClick={({ currentTarget }) => onStart(action, ids, allRows, currentTarget)}
        >
          {action.label}
        </Button>
      ))}
      {running && (
        <>
          <span className="culmen-record-list__progress">
            {t("recordList.progress", { done: running.done, total: running.total })}
          </span>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            {t("recordList.cancel")}
          </Button>
        </>
      )}
    </>
  );
}

interface RunNoticeProps {
  run: RecordRun;
  action: string;
  names: ReadonlyMap<string, string>;
  onDismiss: () => void;
}

export function RunNotice({ run, action, names, onDismiss }: RunNoticeProps) {
  const { t } = useMessages(recordListMessages);
  const { status, done, total, failures, notChanged } = run;
  const title =
    status === "canceled"
      ? t("recordList.actionStopped", { action, done, total })
      : t("recordList.actionFailed", { action, count: notChanged });
  return (
    <Alert.Root
      className="culmen-record-list__notice"
      variant={status === "failed" ? "danger" : "neutral"}
    >
      <Alert.Title>{title}</Alert.Title>
      {failures.length > 0 && (
        <Alert.Description>
          <ul className="culmen-record-list__failures" tabIndex={0} aria-label={title}>
            {failures.map(({ id, message }, at) => (
              <li key={at}>
                {t("recordList.failure", {
                  row: names.get(id) ?? id,
                  message: message.trim() || t("recordList.rowFailed"),
                })}
              </li>
            ))}
          </ul>
        </Alert.Description>
      )}
      <Alert.Close onClick={onDismiss} />
    </Alert.Root>
  );
}
