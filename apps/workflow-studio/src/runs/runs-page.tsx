import "@culmen/css/activity-log.css";
import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/data-table.css";
import "@culmen/css/stack.css";
import type { DataTableSort } from "@culmen/core/data-table";
import { ActivityLog } from "@culmen/solid/activity-log";
import { Badge } from "@culmen/solid/badge";
import { Button } from "@culmen/solid/button";
import { DataTable } from "@culmen/solid/data-table";
import { Stack } from "@culmen/solid/stack";
import { createEffect, createMemo, createSignal, Show, untrack, useContext } from "solid-js";
import { showSeconds } from "../studio/numbers.ts";
import type { Run } from "../studio/run.ts";
import { StudioContext } from "../studio/studio.ts";
import { LoadProblem } from "./load-problem.tsx";
import { stepLooks } from "./looks.ts";

const pageSize = 10;

const emptyText = {
  loading: "Loading the runs",
  ready: "No runs yet. They start with a ticket.",
  failed: "No runs to show.",
};

const time = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const clock = new Intl.DateTimeFormat("en-US", { timeStyle: "medium" });

function RunDetail(props: { id: string; onRunAgain: (run: Run) => void }) {
  const studio = useContext(StudioContext);
  const run = createMemo(() => studio.runs().find(({ id }) => id === props.id));
  const isRunning = () => run()?.status === "running";
  const couldStop = untrack(isRunning);
  return (
    <Show when={run()}>
      {(current) => (
        <Stack gap="3" align="start">
          <ActivityLog
            aria-label="Steps of the run"
            entries={current().steps.map((step) => ({
              title: step.label,
              description: step.description ?? stepLooks[step.status].label,
              time: clock.format(step.at),
              tone: stepLooks[step.status].tone,
            }))}
          />
          <Stack direction="row" gap="2">
            <Button
              size="sm"
              variant="outline"
              aria-disabled={isRunning() ? "true" : undefined}
              onClick={() => {
                if (!isRunning()) props.onRunAgain(current());
              }}
            >
              Run again
            </Button>
            <Show when={couldStop}>
              <Button
                size="sm"
                variant="outline"
                danger
                aria-disabled={isRunning() ? undefined : "true"}
                onClick={() => {
                  if (isRunning()) void studio.cancel(props.id);
                }}
              >
                Stop
              </Button>
            </Show>
          </Stack>
        </Stack>
      )}
    </Show>
  );
}

export function RunsPage(props: { open: string | null; onOpen: (id: string | null) => void }) {
  const studio = useContext(StudioContext);
  const [page, setPage] = createSignal(1);
  const [sort, setSort] = createSignal<DataTableSort | null>(null);
  const [shown, setShown] = createSignal(0);
  let area!: HTMLDivElement;

  const placeOf = (id: string | null | undefined) =>
    studio.runs().findIndex((run) => run.id === id);
  const front = createMemo<{ id: string | undefined; count: number; shown: number }>(
    (before = { id: undefined, count: 0, shown: 0 }) => {
      const count = placeOf(before.id);
      const open = placeOf(props.open);
      const isReading = open === -1 ? page() > 1 : open >= count;
      const isOpenHeld = open !== -1 && open < count;
      const isHeld = isReading || (before.count > 0 && !isOpenHeld);
      return count !== -1 && isHeld && shown() === before.shown
        ? { ...before, count }
        : { id: studio.runs()[0]?.id, count: 0, shown: shown() };
    },
  );
  const showNew = () => {
    setSort(null);
    setPage(1);
    setShown((times) => times + 1);
  };
  const openAtFirst = createMemo(() =>
    studio.history() === "loading" ? -1 : untrack(() => placeOf(props.open)),
  );
  createEffect(openAtFirst, (place) => {
    if (place !== -1) setPage(Math.floor(place / pageSize) + 1);
  });
  createEffect(
    () => props.open !== null && placeOf(props.open) !== -1,
    (isThere, wasThere) => {
      if (isThere || !wasThere || untrack(() => props.open) === null) return;
      props.onOpen(null);
      area.focus();
    },
  );
  const runAgain = (run: Run) => {
    const id = studio.runAgain(run);
    if (!id) return;
    showNew();
    props.onOpen(id);
    requestAnimationFrame(() =>
      area.querySelector<HTMLElement>('table [aria-expanded="true"]')?.focus(),
    );
  };

  return (
    <div class="scroll" ref={(element) => (area = element)} tabindex={-1}>
      <LoadProblem onRetry={() => area.focus()} />
      <Show when={front().count > 0}>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            props.onOpen(null);
            showNew();
            area.focus();
          }}
        >
          {`Show ${front().count} new ${front().count === 1 ? "run" : "runs"}`}
        </Button>
      </Show>
      <DataTable<Run>
        caption="Runs of the workflow"
        data={studio.runs().slice(front().count)}
        getRowId={(run) => run.id}
        rowLabel={(run) => run.ticket.subject}
        sort={sort()}
        onSortChange={setSort}
        page={page()}
        onPageChange={setPage}
        defaultPageSize={pageSize}
        expanded={props.open ? [props.open] : []}
        onExpandedChange={(ids) => props.onOpen(ids.find((id) => id !== props.open) ?? null)}
        rowDetail={(run) => <RunDetail id={run.id} onRunAgain={runAgain} />}
        empty={emptyText[studio.history()]}
        columns={[
          { key: "ticket", header: "Ticket", value: (run) => run.ticket.subject },
          { key: "from", header: "From", nowrap: true, value: (run) => run.ticket.from },
          {
            key: "status",
            header: "Status",
            sortable: true,
            cell: (run) => (
              <Badge tone={stepLooks[run.status].badge}>{stepLooks[run.status].label}</Badge>
            ),
          },
          {
            key: "startedAt",
            header: "Started",
            sortable: true,
            nowrap: true,
            cell: (run) => time.format(run.startedAt),
          },
          {
            key: "time",
            header: "Time",
            align: "end",
            nowrap: true,
            sortable: true,
            value: (run) => (run.endedAt === undefined ? null : run.endedAt - run.startedAt),
            cell: (run) =>
              run.endedAt === undefined ? "" : showSeconds((run.endedAt - run.startedAt) / 1000),
          },
        ]}
      />
    </div>
  );
}
