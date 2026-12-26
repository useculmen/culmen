"use client";

import {
  describeCounts,
  importedRows,
  refusedRows,
  type ImportState,
} from "@culmen/core/engines/import";
import { Description, Root as Alert, Title } from "../alert/alert.tsx";
import { Button } from "../button/button.tsx";
import { WholeProgress as Progress } from "../progress/progress.tsx";
import { useImport, useImportPart } from "./context.ts";
import { ProblemAlert } from "./problem-alert.tsx";

const shownRefusals = 100;

type Sending = NonNullable<ImportState["sending"]>;

type Result = NonNullable<ImportState["result"]>;

function Lines({ lines }: { lines: readonly string[] }) {
  return (
    <>
      {lines.map((line) => (
        <p className="culmen-data-import__line" key={line}>
          {line}
        </p>
      ))}
    </>
  );
}

function Running({ sending: { sent, total, isCanceling } }: { sending: Sending }) {
  const { session, t, hasList } = useImport();
  const amount = t("dataImport.sent", { sent, total });
  return (
    <>
      <Progress
        className="culmen-data-import__progress"
        label={t("dataImport.importing")}
        aria-valuetext={amount}
        value={(sent / Math.max(total, 1)) * 100}
      />
      <p className="culmen-data-import__summary">
        {hasList ? `${amount}. ${t("dataImport.goesOn")}` : amount}
      </p>
      <div className="culmen-data-import__actions">
        <Button
          className="culmen-data-import__cancel"
          variant="outline"
          aria-disabled={isCanceling ? "true" : undefined}
          onClick={() => session.cancel()}
        >
          {t(isCanceling ? "dataImport.canceling" : "dataImport.cancel")}
        </Button>
      </div>
    </>
  );
}

function Failed({ sending }: { sending: Sending }) {
  const { session, t } = useImport();
  return (
    <ProblemAlert title={t("dataImport.sendFailed")} onRetry={() => void session.retry()}>
      <Description>
        <Lines
          lines={[
            t("dataImport.sent", { sent: sending.sent, total: sending.total }),
            ...describeCounts({ sending, result: undefined }, t),
          ]}
        />
      </Description>
    </ProblemAlert>
  );
}

function Ended({ result, sending }: { result: Result; sending: Sending }) {
  const { t } = useImport();
  const { status, refused } = result;
  const isDone = status === "done";
  const imported = t("dataImport.done", { count: importedRows(result) });
  const lines = [...(isDone ? [] : [imported]), ...describeCounts({ result, sending }, t)];
  return (
    <>
      <Alert variant={isDone ? "success" : "neutral"}>
        <Title>{isDone ? imported : t("dataImport.canceled")}</Title>
        {lines.length > 0 && (
          <Description>
            <Lines lines={lines} />
          </Description>
        )}
      </Alert>
      {refused.length > 0 && (
        <ul
          className="culmen-data-import__refused"
          role="list"
          aria-label={t("dataImport.refused", { count: refusedRows(result) })}
          tabIndex={0}
        >
          {refused.slice(0, shownRefusals).map(({ row, message }, index) => (
            <li key={index}>
              {row === undefined ? message : t("dataImport.refusedRow", { row, message })}
            </li>
          ))}
          {refused.length > shownRefusals && (
            <li>{t("dataImport.more", { count: refused.length - shownRefusals })}</li>
          )}
        </ul>
      )}
    </>
  );
}

export function ResultStep() {
  const { session, t, isDisabled, hasTable } = useImport();
  const sending = useImportPart(session, (state) => state.sending);
  const result = useImportPart(session, (state) => state.result);
  if (!sending) return null;
  if (sending.status === "running") return <Running sending={sending} />;
  return (
    <>
      {sending.status === "failed" && <Failed sending={sending} />}
      {result && <Ended result={result} sending={sending} />}
      {!hasTable && (
        <div className="culmen-data-import__actions">
          <Button
            className="culmen-data-import__again"
            variant="outline"
            disabled={isDisabled}
            onClick={() => session.reset()}
          >
            {t("dataImport.again")}
          </Button>
        </div>
      )}
    </>
  );
}
