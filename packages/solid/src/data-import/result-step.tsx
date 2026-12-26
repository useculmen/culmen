import { createMemo, For, Show } from "solid-js";
import { describeCounts, importedRows, refusedRows } from "@culmen/core/engines/import";
import { Alert } from "../alert/alert.tsx";
import { Button } from "../button/button.tsx";
import { Progress } from "../progress/progress.tsx";
import { useImport } from "./context.ts";
import { ProblemAlert } from "./problem-alert.tsx";

const shownRefusals = 100;

export function ResultStep() {
  const { session, state, t, isDisabled, hasTable, hasList } = useImport();
  const sending = () => state().sending;
  const result = createMemo(() => state().result);
  const refused = createMemo(() => result()?.refused ?? []);
  const counts = createMemo(() => describeCounts(state(), t));
  const isRunning = () => sending()?.status === "running";
  const sent = () =>
    t("dataImport.sent", { sent: sending()?.sent ?? 0, total: sending()?.total ?? 0 });
  return (
    <>
      <Show when={isRunning()}>
        <Progress
          class="culmen-data-import__progress"
          label={t("dataImport.importing")}
          aria-valuetext={sent()}
          value={((sending()?.sent ?? 0) / Math.max(sending()?.total ?? 1, 1)) * 100}
        />
        <p class="culmen-data-import__summary">
          {sent()}
          <Show when={hasList()}>{`. ${t("dataImport.goesOn")}`}</Show>
        </p>
        <div class="culmen-data-import__actions">
          <Button
            class="culmen-data-import__cancel"
            variant="outline"
            aria-disabled={sending()?.isCanceling ? "true" : undefined}
            onClick={session.cancel}
          >
            {t(sending()?.isCanceling ? "dataImport.canceling" : "dataImport.cancel")}
          </Button>
        </div>
      </Show>
      <Show when={sending()?.status === "failed"}>
        <ProblemAlert title={t("dataImport.sendFailed")} onRetry={() => void session.retry()}>
          <Alert.Description>
            <p class="culmen-data-import__line">{sent()}</p>
            <For each={counts()} keyed={false}>
              {(line) => <p class="culmen-data-import__line">{line()}</p>}
            </For>
          </Alert.Description>
        </ProblemAlert>
      </Show>
      <Show when={result()}>
        {(ended) => (
          <Alert.Root variant={ended().status === "done" ? "success" : "neutral"}>
            <Alert.Title>
              {ended().status === "done"
                ? t("dataImport.done", { count: importedRows(ended()) })
                : t("dataImport.canceled")}
            </Alert.Title>
            <Show when={counts().length > 0 || ended().status === "canceled"}>
              <Alert.Description>
                <Show when={ended().status === "canceled"}>
                  <p class="culmen-data-import__line">
                    {t("dataImport.done", { count: importedRows(ended()) })}
                  </p>
                </Show>
                <For each={counts()} keyed={false}>
                  {(line) => <p class="culmen-data-import__line">{line()}</p>}
                </For>
              </Alert.Description>
            </Show>
          </Alert.Root>
        )}
      </Show>
      <Show when={refused().length > 0}>
        <ul
          class="culmen-data-import__refused"
          role="list"
          aria-label={t("dataImport.refused", { count: refusedRows({ refused: refused() }) })}
          tabindex="0"
        >
          <For each={refused().slice(0, shownRefusals)} keyed={false}>
            {(one) => (
              <li>
                {one().row === undefined
                  ? one().message
                  : t("dataImport.refusedRow", { row: one().row!, message: one().message })}
              </li>
            )}
          </For>
          <Show when={refused().length > shownRefusals}>
            <li>{t("dataImport.more", { count: refused().length - shownRefusals })}</li>
          </Show>
        </ul>
      </Show>
      <Show when={!isRunning() && !hasTable()}>
        <div class="culmen-data-import__actions">
          <Button
            class="culmen-data-import__again"
            variant="outline"
            disabled={isDisabled()}
            onClick={session.reset}
          >
            {t("dataImport.again")}
          </Button>
        </div>
      </Show>
    </>
  );
}
