import "@culmen/css/chart.css";
import "@culmen/css/stat.css";
import "@culmen/css/table.css";
import "@culmen/css/text.css";
import { Chart } from "@culmen/solid/chart";
import { Stat } from "@culmen/solid/stat";
import { Table } from "@culmen/solid/table";
import { Text } from "@culmen/solid/text";
import { createMemo, For, Match, Show, Switch } from "solid-js";
import {
  byDay,
  byLastStep,
  countOf,
  failures,
  middleTime,
  showPercent,
  showSeconds,
} from "../studio/numbers.ts";
import type { Run } from "../studio/run.ts";
import type { TileKind } from "./tiles.ts";

const ended = [
  { key: "done", label: "Done" },
  { key: "failed", label: "Failed" },
];

function Figure(props: { value: string; note: string }) {
  return (
    <Stat.Root>
      <Stat.Value>{props.value}</Stat.Value>
      <Stat.Change>{props.note}</Stat.Change>
    </Stat.Root>
  );
}

export function TileContent(props: { kind: TileKind; runs: readonly Run[]; days: number }) {
  const done = createMemo(() => countOf(props.runs, "done"));
  const failed = createMemo(() => failures(props.runs));
  return (
    <Switch>
      <Match when={props.kind === "runs"}>
        <Figure value={String(props.runs.length)} note={`In ${props.days} days`} />
      </Match>
      <Match when={props.kind === "finished"}>
        <Figure value={showPercent(done(), props.runs.length)} note={`${done()} runs`} />
      </Match>
      <Match when={props.kind === "failed"}>
        <Figure value={String(failed().length)} note="Open Runs to try again" />
      </Match>
      <Match when={props.kind === "time"}>
        <Figure value={showSeconds(middleTime(props.runs))} note="Half of the runs are faster" />
      </Match>
      <Match when={props.kind === "perDay"}>
        <Chart
          aria-label="Runs per day"
          data={byDay(props.runs, props.days)}
          x="day"
          xLabel="Day"
          stacked
          series={ended}
        />
      </Match>
      <Match when={props.kind === "endings"}>
        <Chart
          aria-label="Runs by their last step"
          kind="donut"
          data={byLastStep(props.runs)}
          x="step"
          xLabel="Last step"
          series={[{ key: "count", label: "Runs" }]}
        />
      </Match>
      <Match when={props.kind === "failures"}>
        <Show when={failed().length > 0} fallback={<Text tone="muted">No run failed.</Text>}>
          <Table.Root>
            <Table.Head>
              <Table.Row>
                <Table.Header>Ticket</Table.Header>
                <Table.Header>Problem</Table.Header>
              </Table.Row>
            </Table.Head>
            <Table.Body>
              <For each={failed().slice(0, 5)} keyed={(run) => run.id}>
                {(run) => (
                  <Table.Row>
                    <Table.Cell>{run().ticket}</Table.Cell>
                    <Table.Cell>{run().problem}</Table.Cell>
                  </Table.Row>
                )}
              </For>
            </Table.Body>
          </Table.Root>
        </Show>
      </Match>
    </Switch>
  );
}
