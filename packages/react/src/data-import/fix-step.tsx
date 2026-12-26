"use client";

import {
  replacementsOf,
  type ImportProblem,
  type ImportReplacement,
  type ImportState,
} from "@culmen/core/engines/import";
import { memo, useEffect, useState, type ComponentType } from "react";
import { Button } from "../button/button.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { LoadState } from "../load-state/load-state.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { WholeProgress as Progress } from "../progress/progress.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { useImport, useImportPart } from "./context.ts";
import { FormatSelect, StepAlert } from "./match-step.tsx";
import { ProblemAlert } from "./problem-alert.tsx";

interface Loaded {
  Rows: ComponentType<{ isOnlyProblems: boolean }>;
}

const loadRows = (onLoad: (loaded: Loaded) => void, onFail: () => void) =>
  void import("./rows.tsx").then(({ Rows }) => onLoad({ Rows }), onFail);

export const loadRowsSoon = () =>
  loadRows(
    () => undefined,
    () => undefined,
  );

function Replace({ replacement: { field, text, options } }: { replacement: ImportReplacement }) {
  const { session, t, isDisabled } = useImport();
  const [next, setNext] = useState("");
  const label = t("dataImport.replaceWith", { value: text || t("dataImport.blank") });
  const replace = (value: string) => session.replaceAll(field, text, value);
  return (
    <li className="culmen-data-import__replace">
      {options ? (
        <NativeSelect
          label={label}
          value=""
          placeholder={t("dataImport.choose")}
          disabled={isDisabled}
          items={options}
          onValueChange={replace}
        />
      ) : (
        <>
          <TextField
            label={label}
            value={next}
            disabled={isDisabled}
            onValueChange={setNext}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing || next === "") return;
              event.preventDefault();
              replace(next);
            }}
          />
          <Button
            variant="outline"
            disabled={isDisabled || next === ""}
            onClick={() => replace(next)}
          >
            {t("dataImport.replace")}
          </Button>
        </>
      )}
    </li>
  );
}

const Problem = memo(function Problem({ problem }: { problem: ImportProblem }) {
  const { session, fields, t, isDisabled } = useImport();
  const columns = useImportPart(session, (state) => state.columns);
  const { label, message, count } = problem;
  const replacements = replacementsOf(problem, columns, fields);
  return (
    <li className="culmen-data-import__problem">
      <span className="culmen-data-import__reason">
        {label === undefined ? message : t("form.problemAt", { label, problem: message })}
      </span>
      <span className="culmen-data-import__amount">{t("dataImport.wrong", { count })}</span>
      {problem.canKeep && (
        <Button
          className="culmen-data-import__keep"
          variant="outline"
          size="sm"
          disabled={isDisabled}
          onClick={() => session.keepNumbers(problem.field!)}
        >
          {t("dataImport.keep", { count, label: label! })}
        </Button>
      )}
      {replacements.length > 0 && (
        <ul className="culmen-data-import__replacements" role="list">
          {replacements.map((replacement) => (
            <Replace key={replacement.text} replacement={replacement} />
          ))}
        </ul>
      )}
    </li>
  );
});

function Counts() {
  const { session, t } = useImport();
  const { ready, wrong, skipped, formulas } = useImportPart(session, (state) => state.counts);
  return (
    <>
      <ul className="culmen-data-import__counts" role="list">
        <li className="culmen-data-import__count" data-status="done">
          {t("dataImport.ready", { count: ready })}
        </li>
        {wrong > 0 && (
          <li className="culmen-data-import__count" data-status="failed">
            {t("dataImport.wrong", { count: wrong })}
          </li>
        )}
        {skipped > 0 && (
          <li className="culmen-data-import__count" data-status="skipped">
            {t("dataImport.skipped", { count: skipped })}
          </li>
        )}
      </ul>
      {formulas > 0 && (
        <p className="culmen-data-import__summary">
          {t("dataImport.formulas", { count: formulas })}
        </p>
      )}
    </>
  );
}

function Checking() {
  const { session, t } = useImport();
  const { status, done, total } = useImportPart(session, (state) => state.checking);
  if (status === "failed")
    return (
      <ProblemAlert title={t("dataImport.checkFailed")} onRetry={() => void session.retry()} />
    );
  if (status !== "running" || done >= total) return null;
  return (
    <Progress
      className="culmen-data-import__progress"
      label={t("dataImport.checking")}
      value={(done / total) * 100}
    />
  );
}

const unclearColumns = ({ columns }: ImportState) =>
  columns.filter(({ format }) => format?.isAmbiguous);

function Unclear() {
  const { session } = useImport();
  const columns = useImportPart(session, unclearColumns);
  if (columns.length === 0) return null;
  return (
    <div className="culmen-data-import__options">
      {columns.map((column) => (
        <FormatSelect key={column.key} column={column} isNamed />
      ))}
    </div>
  );
}

function Problems() {
  const { session, t } = useImport();
  const problems = useImportPart(session, (state) => state.problems);
  if (problems.length === 0) return null;
  return (
    <ul
      className="culmen-data-import__problems"
      role="list"
      aria-label={t("dataImport.problems")}
      tabIndex={0}
    >
      {problems.map((problem) => (
        <Problem key={JSON.stringify([problem.field, problem.message])} problem={problem} />
      ))}
    </ul>
  );
}

function RowList() {
  const { session, t, isDisabled } = useImport();
  const wrong = useImportPart(session, ({ counts }) => counts.wrong);
  const [chosen, setChosen] = useState<boolean>();
  const [loaded, setLoaded] = useState<Loaded>();
  const [isFailed, setIsFailed] = useState(false);
  const isOnlyProblems = chosen ?? wrong > 0;
  useEffect(() => {
    loadRows(setLoaded, () => setIsFailed(true));
  }, []);
  return (
    <>
      <div className="culmen-data-import__tools">
        <Checkbox checked={isOnlyProblems} onCheckedChange={setChosen}>
          {t("dataImport.onlyProblems")}
        </Checkbox>
        {wrong > 0 && (
          <Button
            className="culmen-data-import__skip"
            variant="outline"
            size="sm"
            disabled={isDisabled}
            onClick={() => session.skipRows("wrong")}
          >
            {t("dataImport.skip", { count: wrong })}
          </Button>
        )}
      </div>
      <LoadState
        label={t("dataImport.rows")}
        status={isFailed ? "failed" : loaded ? "done" : "running"}
        empty={false}
        onRetry={() => {
          setIsFailed(false);
          loadRows(setLoaded, () => setIsFailed(true));
        }}
      >
        {loaded && <loaded.Rows isOnlyProblems={isOnlyProblems} />}
      </LoadState>
    </>
  );
}

function Start() {
  const { session, t, isDisabled } = useImport();
  const ready = useImportPart(session, ({ counts }) => counts.ready);
  return (
    <Button
      className="culmen-data-import__start"
      disabled={isDisabled}
      onClick={() => void session.start()}
    >
      {t("dataImport.start", { count: ready })}
    </Button>
  );
}

export function FixStep() {
  const { session, t, isDisabled } = useImport();
  return (
    <>
      <Counts />
      <Checking />
      <StepAlert />
      <Unclear />
      <Problems />
      <RowList />
      <div className="culmen-data-import__actions">
        <Button
          className="culmen-data-import__back"
          variant="outline"
          disabled={isDisabled}
          onClick={() => session.back()}
        >
          {t("dataImport.back")}
        </Button>
        <Start />
      </div>
    </>
  );
}
