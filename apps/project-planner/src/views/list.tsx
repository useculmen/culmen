import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/table.css";
import { Badge } from "@culmen/solid/badge";
import { Button } from "@culmen/solid/button";
import { Table } from "@culmen/solid/table";
import { For, useContext } from "solid-js";
import { PlannerContext } from "../plan/planner.ts";
import { nameOf, showDates } from "../plan/task.ts";

const badges = { "To do": "neutral", Doing: "accent", Done: "success" } as const;

export function ListView(props: { onOpen: (id: string) => void }) {
  const planner = useContext(PlannerContext);
  return (
    <div class="fill wide" role="region" aria-label="Tasks" tabindex="0">
      <Table.Root>
        <Table.Head>
          <Table.Row>
            <For each={["Task", "Status", "Owner", "Dates", "Waits for"]}>
              {(name) => <Table.Header>{name}</Table.Header>}
            </For>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          <For each={planner.tasks()} keyed={(task) => task.id}>
            {(task) => (
              <Table.Row data-task={task().id}>
                <Table.Header scope="row">
                  <Button variant="ghost" size="sm" onClick={() => props.onOpen(task().id)}>
                    {task().label}
                  </Button>
                </Table.Header>
                <Table.Cell class="line">
                  <Badge variant={badges[task().status]}>{task().status}</Badge>
                </Table.Cell>
                <Table.Cell class="line">{nameOf(task().owner)}</Table.Cell>
                <Table.Cell class="line">{showDates(task())}</Table.Cell>
                <Table.Cell class="line">{planner.labelsOf(task().waitsFor)}</Table.Cell>
              </Table.Row>
            )}
          </For>
        </Table.Body>
      </Table.Root>
    </div>
  );
}
