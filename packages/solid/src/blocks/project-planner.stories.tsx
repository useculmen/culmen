import "@culmen/css/alert-dialog.css";
import "@culmen/css/app-shell.css";
import "@culmen/css/avatar.css";
import "@culmen/css/badge.css";
import "@culmen/css/board.css";
import "@culmen/css/button.css";
import "@culmen/css/date-picker.css";
import "@culmen/css/drawer.css";
import "@culmen/css/empty.css";
import "@culmen/css/gantt.css";
import "@culmen/css/heading.css";
import "@culmen/css/native-select.css";
import "@culmen/css/scheduler.css";
import "@culmen/css/stack.css";
import "@culmen/css/table.css";
import "@culmen/css/text.css";
import "@culmen/css/toast.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import "@culmen/css/scope-switcher.css";
import type { ActivityTone, Scope } from "@culmen/core";
import {
  planTasks,
  type GanttTask,
  type ScheduledEvent,
  type TaskMove,
  type TaskMoveRequest,
} from "@culmen/core/engines/time";
import { createMemo, createSignal, For, Match, Show, Switch, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AlertDialog } from "../alert-dialog/alert-dialog.tsx";
import { AppShell } from "../app-shell/app-shell.tsx";
import { Avatar } from "../avatar/avatar.tsx";
import { Badge } from "../badge/badge.tsx";
import { Board } from "../board/board.tsx";
import { Button } from "../button/button.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { Drawer } from "../drawer/drawer.tsx";
import { Empty } from "../empty/empty.tsx";
import { Gantt } from "../gantt/gantt.tsx";
import { Heading } from "../heading/heading.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { ScopeSwitcher } from "../scope-switcher/scope-switcher.tsx";
import { Scheduler } from "../scheduler/scheduler.tsx";
import { Stack } from "../stack/stack.tsx";
import { Table } from "../table/table.tsx";
import { Text } from "../text/text.tsx";
import { createToaster, Toaster, undoAction } from "../toast/toast.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";

const statuses = ["To do", "Doing", "Done"] as const;

type Status = (typeof statuses)[number];

const tones: Record<Status, ActivityTone> = {
  "To do": "neutral",
  Doing: "neutral",
  Done: "success",
};
const badges = { "To do": "neutral", Doing: "accent", Done: "success" } as const;

const people = ["Ada Okafor", "Omar Haddad", "Mona Castillo"] as const;

interface PlanTask extends GanttTask {
  status: Status;
  owner: (typeof people)[number];
}

const progressOf = { "To do": 0, Doing: 50, Done: 100 } as const;

const withStatus = (entry: PlanTask, status: Status): PlanTask => ({
  ...entry,
  status,
  ...(entry.end !== undefined && { progress: progressOf[status] }),
});

const task = (
  id: string,
  label: string,
  start: string,
  end: string | undefined,
  owner: 0 | 1 | 2,
  status: Status,
  waitsFor: string[] = [],
): PlanTask =>
  withStatus(
    {
      id,
      label,
      start: `2027-${start}`,
      ...(end !== undefined && { end: `2027-${end}` }),
      owner: people[owner],
      status,
      waitsFor,
    },
    status,
  );

const launch: PlanTask[] = [
  task("talk", "Talk to customers", "03-01", "03-05", 0, "Done"),
  task("scope", "Agree the scope", "03-08", "03-10", 0, "Done", ["talk"]),
  task("draw", "Draw the pages", "03-11", "03-19", 2, "Doing", ["scope"]),
  task("copy", "Write the copy", "03-15", "03-22", 1, "Doing", ["scope"]),
  task("build", "Build the pages", "03-22", "04-02", 1, "To do", ["draw"]),
  task("check", "Check with a screen reader", "04-05", "04-07", 2, "To do", ["build"]),
  task("launch", "Launch", "04-08", undefined, 0, "To do", ["check", "copy"]),
];

const officeMove: PlanTask[] = [
  task("lease", "Sign the lease", "03-02", "03-04", 0, "Done"),
  task("desks", "Order the desks", "03-08", "03-12", 1, "Doing", ["lease"]),
  task("network", "Set up the network", "03-15", "03-19", 2, "To do", ["lease"]),
  task("day", "Moving day", "03-26", undefined, 0, "To do", ["desks", "network"]),
];

const projects: readonly Scope[] = [
  { value: "website", label: "Website launch", description: "Marketing" },
  { value: "office", label: "Office move", description: "Operations" },
];

const calendar = { workdays: [1, 2, 3, 4, 5] } as const;
const now = "2027-03-17T10:00";

const views = ["List", "Board", "Calendar", "Timeline"] as const;

type View = (typeof views)[number];

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const datesOf = ({ start, end }: Pick<PlanTask, "start" | "end">) =>
  day.formatRange(new Date(start!), new Date(end ?? start!));

function ProjectPlanner(props: { view: View; tasks?: PlanTask[] }) {
  const toaster = createToaster();
  const [plans, setPlans] = createSignal<Record<string, PlanTask[]>>(
    untrack(() => ({ website: props.tasks ?? launch, office: officeMove })),
  );
  const [project, setProject] = createSignal("website");
  const tasks = () => plans()[project()]!;
  const setTasks = (next: PlanTask[], of = project()) =>
    setPlans((all) => ({ ...all, [of]: next }));
  const [view, setView] = createSignal<View>(untrack(() => props.view));
  const [opened, setOpened] = createSignal<string | null>(null);
  const [asked, setAsked] = createSignal<TaskMoveRequest | null>(null);
  const [asking, setAsking] = createSignal(false);
  const plan = createMemo(() => planTasks(tasks(), calendar));
  const labelOf = (id: string) => plan().row(id)?.task.label ?? id;

  const save = (next: PlanTask[], message: string) => {
    const before = tasks();
    const changed = project();
    setTasks(next);
    toaster.dismiss("refused");
    toaster.success(message, {
      id: "saved",
      action: undoAction({ label: "Undo", onAction: () => setTasks(before, changed) }),
    });
  };
  const edit = (id: string, change: (entry: PlanTask) => PlanTask) =>
    save(
      tasks().map((entry) => (entry.id === id ? change(entry) : entry)),
      `Changed ${labelOf(id)}`,
    );
  const applyMove = (request: TaskMoveRequest) => {
    const result = plan().move(request);
    if (result?.status !== "moved") return;
    const count = result.move.changes.length;
    save(result.tasks, count === 1 ? `Moved ${labelOf(request.task)}` : `Moved ${count} tasks`);
  };
  const move = (request: TaskMoveRequest): "moved" | "refused" | "asks" => {
    const result = plan().move(request);
    if (result?.status === "blocked")
      toaster.error(
        `${labelOf(request.task)} has to wait until ${result.by.map(labelOf).join(" and ")} ends`,
        { id: "refused" },
      );
    if (result?.status !== "moved") return "refused";
    if (result.move.changes.length === 1) {
      applyMove(request);
      return "moved";
    }
    setAsked(request);
    setAsking(true);
    return "asks";
  };
  const openTask = createMemo<PlanTask | undefined>(
    (last) => (plan().row(opened() ?? "")?.task as PlanTask | undefined) ?? last,
  );
  const openProject = (next: string) => {
    setOpened(null);
    setAsking(false);
    setProject(next);
  };
  let region: HTMLDivElement | undefined;
  const addFirst = () => {
    setTasks([launch[0]!]);
    queueMicrotask(() => region?.focus());
  };
  const followers = createMemo<TaskMove["changes"]>((shown) => {
    const request = asked();
    const result = request && asking() && plan().move(request);
    return result && result.status === "moved"
      ? result.move.changes.filter((change) => change.task !== request.task)
      : (shown ?? []);
  });

  const Fields = (own: { task: PlanTask }) => (
    <Stack direction="row" gap="3" wrap>
      <NativeSelect
        size="sm"
        label="Status"
        items={[...statuses]}
        value={own.task.status}
        onValueChange={(status) =>
          edit(own.task.id, (entry) => withStatus(entry, status as Status))
        }
      />
      <NativeSelect
        size="sm"
        label="Owner"
        items={[...people]}
        value={own.task.owner}
        onValueChange={(owner) =>
          edit(own.task.id, (entry) => ({ ...entry, owner: owner as PlanTask["owner"] }))
        }
      />
    </Stack>
  );

  const List = () => (
    <div
      role="region"
      aria-label="Tasks"
      tabindex="0"
      style={{ overflow: "auto", "block-size": "100%" }}
    >
      <Table.Root>
        <Table.Head>
          <Table.Row>
            <For each={["Task", "Status", "Owner", "Dates", "Waits for"]}>
              {(name) => <Table.Header>{name}</Table.Header>}
            </For>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          <For each={tasks()} keyed={(entry) => entry.id}>
            {(entry) => (
              <Table.Row>
                <Table.Header scope="row">
                  <Button
                    variant="ghost"
                    size="sm"
                    style={{ "margin-inline-start": "calc(var(--culmen-space-3) * -1)" }}
                    onClick={() => setOpened(entry().id)}
                  >
                    {entry().label}
                  </Button>
                </Table.Header>
                <Table.Cell>
                  <Badge variant={badges[entry().status]}>{entry().status}</Badge>
                </Table.Cell>
                <Table.Cell style={{ "white-space": "nowrap" }}>{entry().owner}</Table.Cell>
                <Table.Cell style={{ "white-space": "nowrap" }}>{datesOf(entry())}</Table.Cell>
                <Table.Cell style={{ "white-space": "nowrap" }}>
                  {entry().waitsFor?.map(labelOf).join(", ")}
                </Table.Cell>
              </Table.Row>
            )}
          </For>
        </Table.Body>
      </Table.Root>
    </div>
  );

  const TaskBoard = () => (
    <Board
      aria-label="Tasks by status"
      style={{ "block-size": "100%" }}
      headingLevel={2}
      columns={statuses.map((status) => ({ id: status, label: status }))}
      cards={tasks().map((entry) => ({ ...entry, column: entry.status }))}
      onCardPress={(card) => setOpened(card.id)}
      onCardsChange={(cards, { move: { card, to } }) =>
        save(
          cards.map(({ column, ...entry }) => withStatus(entry, column as Status)),
          `Moved ${labelOf(card)} to ${to}`,
        )
      }
    >
      {(card) => (
        <Stack direction="row" align="center" gap="2">
          <Avatar name={card.owner} size="sm" />
          <Text size="sm" tone="muted">
            {datesOf(card)}
          </Text>
        </Stack>
      )}
    </Board>
  );

  const TaskCalendar = () => (
    <Scheduler
      aria-label="Tasks by day"
      style={{ "block-size": "100%" }}
      defaultView="month"
      views={["month"]}
      now={now}
      defaultDate="2027-03-17"
      events={tasks().map(({ id, label, start, end, status }): ScheduledEvent => ({
        id,
        title: label,
        start: start!,
        end: end ?? start!,
        tone: tones[status],
      }))}
      onEventsChange={(_events, details) => {
        const { event, from, to } = details.move;
        const resized =
          details.reason === "submit" || from.start === to.start || from.end === to.end;
        const milestone = plan().row(event)?.milestone && to.start === to.end;
        const answer = move({
          task: event,
          start: to.start,
          ...(resized && !milestone && { end: to.end }),
        });
        if (answer === "asks") details.ask();
        else if (answer === "refused") details.cancel();
      }}
    >
      {(event) => (
        <Show when={plan().row(event.id)?.task}>{(entry) => <Fields task={entry()} />}</Show>
      )}
    </Scheduler>
  );

  const Timeline = () => (
    <Gantt
      aria-label="Tasks along the time"
      style={{ "block-size": "100%" }}
      calendar={calendar}
      now={now}
      tasks={tasks()}
      onTasksChange={(next, { move: { task: moved, changes } }) =>
        save(
          next,
          changes.length === 1 ? `Moved ${labelOf(moved)}` : `Moved ${changes.length} tasks`,
        )
      }
    >
      {(entry) => <Fields task={entry} />}
    </Gantt>
  );

  return (
    <AppShell.Root>
      <AppShell.Main
        style={{
          display: "flex",
          "flex-direction": "column",
          gap: "var(--culmen-space-4)",
          "box-sizing": "border-box",
          "inline-size": "100%",
          "block-size": "100dvh",
          padding: "var(--culmen-space-4)",
          overflow: "auto",
        }}
      >
        <Stack as="header" direction="row" align="center" justify="between" gap="3" wrap>
          <Stack gap="1">
            <Stack direction="row" align="center" gap="1">
              <Heading level={1} size="lg">
                {projects.find((entry) => entry.value === project())!.label}
              </Heading>
              <ScopeSwitcher
                compact
                label="Project"
                scopes={projects}
                value={project()}
                onValueChange={openProject}
              />
            </Stack>
            <Text tone="muted">
              {tasks().filter(({ status }) => status === "Done").length} of {tasks().length} tasks
              done
            </Text>
          </Stack>
          <ToggleGroup
            aria-label="View"
            value={[view()]}
            onValueChange={(value, details) => {
              const next = value.find((entry) => entry !== view());
              if (next) setView(next as View);
              else details.cancel();
            }}
          >
            <For each={views}>
              {(entry) => (
                <Toggle value={entry} variant="outline" size="sm">
                  {entry}
                </Toggle>
              )}
            </For>
          </ToggleGroup>
        </Stack>
        <div
          ref={(element) => (region = element)}
          role="region"
          aria-label="Plan"
          tabindex="-1"
          style={{ flex: "1", "min-block-size": "20rem", outline: "none" }}
        >
          <Show
            when={tasks().length > 0}
            fallback={
              <Empty.Root>
                <Empty.Title level={2}>No tasks yet</Empty.Title>
                <Empty.Description>
                  Add the first one, then say what it waits for.
                </Empty.Description>
                <Empty.Actions>
                  <Button onClick={addFirst}>Add a task</Button>
                </Empty.Actions>
              </Empty.Root>
            }
          >
            <Switch>
              <Match when={view() === "List"}>
                <List />
              </Match>
              <Match when={view() === "Board"}>
                <TaskBoard />
              </Match>
              <Match when={view() === "Calendar"}>
                <TaskCalendar />
              </Match>
              <Match when={view() === "Timeline"}>
                <Timeline />
              </Match>
            </Switch>
          </Show>
        </div>
      </AppShell.Main>
      <Drawer.Root open={opened() !== null} onOpenChange={(open) => !open && setOpened(null)}>
        <Drawer.Content>
          <Show when={openTask()}>
            {(entry) => (
              <>
                <Drawer.Header>
                  <Drawer.Title>{entry().label}</Drawer.Title>
                  <Drawer.Description>
                    {entry().waitsFor?.length
                      ? `Waits for ${entry().waitsFor!.map(labelOf).join(" and ")}`
                      : "Waits for nothing"}
                  </Drawer.Description>
                </Drawer.Header>
                <Drawer.Body>
                  <Stack gap="4">
                    <Fields task={entry()} />
                    <DatePicker
                      label={entry().end ? "Start" : "Date"}
                      value={entry().start!}
                      onValueChange={(start, details) => {
                        if (start && move({ task: entry().id, start }) !== "moved")
                          details.cancel();
                      }}
                    />
                    <Show when={entry().end}>
                      {(end) => (
                        <DatePicker
                          label="End"
                          value={end()}
                          min={entry().start!}
                          onValueChange={(next, details) => {
                            if (next && move({ task: entry().id, end: next }) !== "moved")
                              details.cancel();
                          }}
                        />
                      )}
                    </Show>
                  </Stack>
                </Drawer.Body>
              </>
            )}
          </Show>
        </Drawer.Content>
      </Drawer.Root>
      <AlertDialog.Root open={asking()} onOpenChange={setAsking}>
        <AlertDialog.Content>
          <AlertDialog.Title>Move {followers().length + 1} tasks?</AlertDialog.Title>
          <AlertDialog.Description>
            Linked tasks wait for {labelOf(asked()?.task ?? "")} and move with it.
          </AlertDialog.Description>
          <AlertDialog.Body>
            <ul style={{ margin: "0", "padding-inline-start": "var(--culmen-space-5)" }}>
              <For each={followers()} keyed={(change) => change.task}>
                {(change) => (
                  <li>
                    {labelOf(change().task)}: {datesOf(change().from)} to {datesOf(change().to)}
                  </li>
                )}
              </For>
            </ul>
          </AlertDialog.Body>
          <AlertDialog.Actions>
            <AlertDialog.Close variant="outline">Cancel</AlertDialog.Close>
            <AlertDialog.Close onClick={() => applyMove(asked()!)}>Move them</AlertDialog.Close>
          </AlertDialog.Actions>
        </AlertDialog.Content>
      </AlertDialog.Root>
      <Toaster toaster={toaster} />
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Project planner",
  parameters: {
    screenshot: { width: 1280, height: 720 },
    layout: "fullscreen",
    docs: { story: { height: "46rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const PlannerTimeline: Story = {
  parameters: { phoneHeight: 720 },
  render: () => <ProjectPlanner view="Timeline" />,
};

export const PlannerList: Story = { render: () => <ProjectPlanner view="List" /> };

export const PlannerBoard: Story = { render: () => <ProjectPlanner view="Board" /> };

export const PlannerCalendar: Story = { render: () => <ProjectPlanner view="Calendar" /> };

export const PlannerEmpty: Story = {
  render: () => <ProjectPlanner view="Timeline" tasks={[]} />,
};
