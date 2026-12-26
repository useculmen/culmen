import { createMemo, createSignal, For, onSettled, Show, type Component } from "solid-js";
import { replacementsOf, type ImportProblem } from "@culmen/core/engines/import";
import type { ImportReplacement } from "@culmen/core/engines/import";
import { Button } from "../button/button.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { LoadState } from "../load-state/load-state.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Progress } from "../progress/progress.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { useImport } from "./context.ts";
import { FormatSelect } from "./match-step.tsx";
import { ProblemAlert } from "./problem-alert.tsx";

const loadRows = () => import("./rows.tsx").then(({ Rows }) => Rows);

export const loadRowsSoon = () => void loadRows().catch(() => undefined);

function Replace(props: { replacement: ImportReplacement }) {
  const { session, t, isDisabled } = useImport();
  const [text, setText] = createSignal("");
  const label = () =>
    t("dataImport.replaceWith", { value: props.replacement.text || t("dataImport.blank") });
  const replace = (next: string) =>
    session.replaceAll(props.replacement.field, props.replacement.text, next);
  return (
    <li class="culmen-data-import__replace">
      <Show
        when={props.replacement.options}
        fallback={
          <>
            <TextField
              label={label()}
              value={text()}
              disabled={isDisabled()}
              onValueChange={setText}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.isComposing || text() === "") return;
                event.preventDefault();
                replace(text());
              }}
            />
            <Button
              variant="outline"
              disabled={isDisabled() || text() === ""}
              onClick={() => replace(text())}
            >
              {t("dataImport.replace")}
            </Button>
          </>
        }
      >
        {(options) => (
          <NativeSelect
            label={label()}
            value=""
            placeholder={t("dataImport.choose")}
            disabled={isDisabled()}
            items={options()}
            onValueChange={replace}
          />
        )}
      </Show>
    </li>
  );
}

function Problem(props: { problem: ImportProblem }) {
  const { session, state, fields, t, isDisabled } = useImport();
  const replacements = createMemo(() => replacementsOf(props.problem, state().columns, fields()));
  return (
    <li class="culmen-data-import__problem">
      <span class="culmen-data-import__reason">
        {props.problem.label === undefined
          ? props.problem.message
          : t("form.problemAt", { label: props.problem.label, problem: props.problem.message })}
      </span>
      <span class="culmen-data-import__amount">
        {t("dataImport.wrong", { count: props.problem.count })}
      </span>
      <Show when={props.problem.canKeep}>
        <Button
          class="culmen-data-import__keep"
          variant="outline"
          size="sm"
          disabled={isDisabled()}
          onClick={() => session.keepNumbers(props.problem.field!)}
        >
          {t("dataImport.keep", { count: props.problem.count, label: props.problem.label! })}
        </Button>
      </Show>
      <Show when={replacements().length > 0}>
        <ul class="culmen-data-import__replacements" role="list">
          <For each={replacements()} keyed={({ text }) => text}>
            {(replacement) => <Replace replacement={replacement()} />}
          </For>
        </ul>
      </Show>
    </li>
  );
}

const problemKey = ({ field, message }: ImportProblem) => JSON.stringify([field, message]);

export function FixStep() {
  const { session, state, t, isDisabled } = useImport();
  const counts = createMemo(() => state().counts);
  const problems = createMemo(() => state().problems);
  const unclear = createMemo(() => state().columns.filter(({ format }) => format?.isAmbiguous));
  const checking = () => state().checking;
  const [chosen, setChosen] = createSignal<boolean>();
  const isOnlyProblems = createMemo(() => chosen() ?? counts().wrong > 0);
  const [Grid, setGrid] = createSignal<Component<{ isOnlyProblems: boolean }>>();
  const [isFailed, setIsFailed] = createSignal(false);
  const load = () => {
    setIsFailed(false);
    loadRows().then(
      (Rows) => void setGrid(() => Rows),
      () => void setIsFailed(true),
    );
  };
  onSettled(load);
  return (
    <>
      <ul class="culmen-data-import__counts" role="list">
        <li class="culmen-data-import__count" data-status="done">
          {t("dataImport.ready", { count: counts().ready })}
        </li>
        <Show when={counts().wrong > 0}>
          <li class="culmen-data-import__count" data-status="failed">
            {t("dataImport.wrong", { count: counts().wrong })}
          </li>
        </Show>
        <Show when={counts().skipped > 0}>
          <li class="culmen-data-import__count" data-status="skipped">
            {t("dataImport.skipped", { count: counts().skipped })}
          </li>
        </Show>
      </ul>
      <Show when={counts().formulas > 0}>
        <p class="culmen-data-import__summary">
          {t("dataImport.formulas", { count: counts().formulas })}
        </p>
      </Show>
      <Show when={checking().status === "running" && checking().done < checking().total}>
        <Progress
          class="culmen-data-import__progress"
          label={t("dataImport.checking")}
          value={(checking().done / checking().total) * 100}
        />
      </Show>
      <Show when={checking().status === "failed"}>
        <ProblemAlert title={t("dataImport.checkFailed")} onRetry={() => void session.retry()} />
      </Show>
      <Show when={state().alert}>
        <ProblemAlert title={state().alert} />
      </Show>
      <Show when={unclear().length > 0}>
        <div class="culmen-data-import__options">
          <For each={unclear()} keyed={({ key }) => key}>
            {(column) => <FormatSelect column={column()} isNamed />}
          </For>
        </div>
      </Show>
      <Show when={problems().length > 0}>
        <ul
          class="culmen-data-import__problems"
          role="list"
          aria-label={t("dataImport.problems")}
          tabindex="0"
        >
          <For each={problems()} keyed={problemKey}>
            {(problem) => <Problem problem={problem()} />}
          </For>
        </ul>
      </Show>
      <div class="culmen-data-import__tools">
        <Checkbox checked={isOnlyProblems()} onCheckedChange={setChosen}>
          {t("dataImport.onlyProblems")}
        </Checkbox>
        <Show when={counts().wrong > 0}>
          <Button
            class="culmen-data-import__skip"
            variant="outline"
            size="sm"
            disabled={isDisabled()}
            onClick={() => session.skipRows("wrong")}
          >
            {t("dataImport.skip", { count: counts().wrong })}
          </Button>
        </Show>
      </div>
      <LoadState
        label={t("dataImport.rows")}
        status={isFailed() ? "failed" : Grid() ? "done" : "running"}
        empty={false}
        onRetry={load}
      >
        <Show when={Grid()} keyed>
          {(Rows) => <Rows isOnlyProblems={isOnlyProblems()} />}
        </Show>
      </LoadState>
      <div class="culmen-data-import__actions">
        <Button
          class="culmen-data-import__back"
          variant="outline"
          disabled={isDisabled()}
          onClick={session.back}
        >
          {t("dataImport.back")}
        </Button>
        <Button
          class="culmen-data-import__start"
          disabled={isDisabled()}
          onClick={() => void session.start()}
        >
          {t("dataImport.start", { count: counts().ready })}
        </Button>
      </div>
    </>
  );
}
