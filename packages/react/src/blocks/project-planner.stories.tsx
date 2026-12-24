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
import {
  badges,
  calendar,
  datesOf,
  launch,
  now,
  officeMove,
  people,
  projects,
  statuses,
  tones,
  views,
  withStatus,
  type PlanTask,
  type Status,
  type View,
} from "@culmen/conformance/samples/project-planner";
import type { BoardChangeDetails } from "@culmen/core/engines/board";
import {
  planTasks,
  type GanttChangeDetails,
  type ScheduleChangeDetails,
  type ScheduledEvent,
  type ScheduleView,
  type TaskMove,
  type TaskMoveRequest,
  type TaskPlan,
} from "@culmen/core/engines/time";
import { memo, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AlertDialog } from "../alert-dialog/index.ts";
import { AppShell } from "../app-shell/index.ts";
import { Avatar } from "../avatar/index.ts";
import { Badge } from "../badge/badge.tsx";
import { Board } from "../board/board.tsx";
import { Button } from "../button/button.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { Drawer } from "../drawer/index.ts";
import { Empty } from "../empty/index.ts";
import { Gantt } from "../gantt/gantt.tsx";
import { Heading } from "../heading/heading.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { ScopeSwitcher } from "../scope-switcher/scope-switcher.tsx";
import { Scheduler } from "../scheduler/scheduler.tsx";
import { Stack } from "../stack/stack.tsx";
import { Table } from "../table/index.ts";
import { Text } from "../text/text.tsx";
import { createToaster, Toaster, undoAction } from "../toast/index.ts";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { createScreenStore, useScreen } from "./screen-store.ts";

type BoardTask = PlanTask & { column: string };

interface PlannerState {
  plans: Record<string, PlanTask[]>;
  project: string;
  view: View;
  opened: string | null;
  asked: TaskMoveRequest | null;
  asking: boolean;
}

const createPlanner = (view: View, first: PlanTask[]) => {
  const toaster = createToaster();
  const { get, set, subscribe } = createScreenStore<PlannerState>({
    plans: { website: first, office: officeMove },
    project: "website",
    view,
    opened: null,
    asked: null,
    asking: false,
  });
  const tasks = () => get().plans[get().project]!;
  const setTasks = (next: PlanTask[], of = get().project) =>
    set({ plans: { ...get().plans, [of]: next } });

  let planned: { from: PlanTask[]; plan: TaskPlan<PlanTask> } | undefined;
  const plan = () => {
    const from = tasks();
    if (planned?.from !== from) planned = { from, plan: planTasks(from, calendar) };
    return planned.plan;
  };
  const task = (id: string) => plan().row(id)?.task;
  const labelOf = (id: string) => task(id)?.label ?? id;

  const save = (next: PlanTask[], message: string) => {
    const before = tasks();
    const changed = get().project;
    setTasks(next);
    toaster.dismiss("refused");
    toaster.success(message, {
      id: "saved",
      action: undoAction({ label: "Undo", onAction: () => setTasks(before, changed) }),
    });
  };
  const saveMove = (next: PlanTask[], moved: string, count: number) =>
    save(next, count === 1 ? `Moved ${labelOf(moved)}` : `Moved ${count} tasks`);
  const edit = (id: string, change: (entry: PlanTask) => PlanTask) =>
    save(
      tasks().map((entry) => (entry.id === id ? change(entry) : entry)),
      `Changed ${labelOf(id)}`,
    );
  const applyMove = (request: TaskMoveRequest) => {
    const result = plan().move(request);
    if (result?.status === "moved")
      saveMove(result.tasks, request.task, result.move.changes.length);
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
    set({ asked: request, asking: true });
    return "asks";
  };

  let shownTask: PlanTask | undefined;
  let following: { asked?: TaskMoveRequest; plan?: object; changes: TaskMove["changes"] } = {
    changes: [],
  };

  return {
    toaster,
    get,
    subscribe,
    tasks,
    task,
    labelOf,
    move,
    waitsFor: ({ waitsFor = [] }: PlanTask, separator: string) =>
      waitsFor.map(labelOf).join(separator),
    openedTask: () => {
      shownTask = task(get().opened ?? "") ?? shownTask;
      return shownTask;
    },
    followers: () => {
      const { asked, asking } = get();
      if (!asked || !asking || (following.asked === asked && following.plan === plan()))
        return following.changes;
      const result = plan().move(asked);
      following = {
        asked,
        plan: plan(),
        changes:
          result?.status === "moved"
            ? result.move.changes.filter((change) => change.task !== asked.task)
            : following.changes,
      };
      return following.changes;
    },
    setView: (next: View) => set({ view: next }),
    open: (id: string) => set({ opened: id }),
    showDrawer: (open: boolean) => {
      if (!open) set({ opened: null });
    },
    setAsking: (asking: boolean) => set({ asking }),
    confirm: () => applyMove(get().asked!),
    openProject: (project: string) => set({ opened: null, asking: false, project }),
    addFirst: () => setTasks([launch[0]!]),
    setStatus: (id: string, status: string) =>
      edit(id, (entry) => withStatus(entry, status as Status)),
    setOwner: (id: string, owner: string) =>
      edit(id, (entry) => ({ ...entry, owner: owner as PlanTask["owner"] })),
    moveCard: (cards: BoardTask[], { move: { card, to } }: BoardChangeDetails) =>
      save(
        cards.map(({ column, ...entry }) => withStatus(entry, column as Status)),
        `Moved ${labelOf(card)} to ${to}`,
      ),
    moveBar: (next: PlanTask[], { move: { task: moved, changes } }: GanttChangeDetails) =>
      saveMove(next, moved, changes.length),
    moveEvent: (_events: ScheduledEvent[], details: ScheduleChangeDetails) => {
      const { event, from, to } = details.move;
      const resized = details.reason === "submit" || from.start === to.start || from.end === to.end;
      const milestone = plan().row(event)?.milestone && to.start === to.end;
      const answer = move({
        task: event,
        start: to.start,
        ...(resized && !milestone && { end: to.end }),
      });
      if (answer === "asks") details.ask();
      else if (answer === "refused") details.cancel();
    },
  };
};

interface PlannerProps {
  planner: ReturnType<typeof createPlanner>;
}

const statusItems = [...statuses];
const ownerItems = [...people];
const columns = statuses.map((status) => ({ id: status, label: status }));
const monthOnly: readonly ScheduleView[] = ["month"];
const wholeHeight = { blockSize: "100%" };
const onOneLine = { whiteSpace: "nowrap" } as const;

function Fields({ planner, id, status, owner }: PlannerProps & Omit<PlanTask, "label">) {
  return (
    <Stack direction="row" gap="3" wrap>
      <NativeSelect
        size="sm"
        label="Status"
        items={statusItems}
        value={status}
        onValueChange={(next) => planner.setStatus(id, next)}
      />
      <NativeSelect
        size="sm"
        label="Owner"
        items={ownerItems}
        value={owner}
        onValueChange={(next) => planner.setOwner(id, next)}
      />
    </Stack>
  );
}

function EventFields({ planner, id }: PlannerProps & { id: string }) {
  const task = useScreen(planner, () => planner.task(id));
  return task && <Fields planner={planner} id={id} status={task.status} owner={task.owner} />;
}

const TaskRow = memo(function TaskRow({ planner, task }: PlannerProps & { task: PlanTask }) {
  const { id, label, status, owner } = task;
  const waitsFor = useScreen(planner, () => planner.waitsFor(task, ", "));
  return (
    <Table.Row>
      <Table.Header scope="row">
        <Button
          variant="ghost"
          size="sm"
          style={{ marginInlineStart: "calc(var(--culmen-space-3) * -1)" }}
          onClick={() => planner.open(id)}
        >
          {label}
        </Button>
      </Table.Header>
      <Table.Cell>
        <Badge variant={badges[status]}>{status}</Badge>
      </Table.Cell>
      <Table.Cell style={onOneLine}>{owner}</Table.Cell>
      <Table.Cell style={onOneLine}>{datesOf(task)}</Table.Cell>
      <Table.Cell style={onOneLine}>{waitsFor}</Table.Cell>
    </Table.Row>
  );
});

function TaskRows({ planner }: PlannerProps) {
  const tasks = useScreen(planner, planner.tasks);
  return (
    <>
      {tasks.map((task) => (
        <TaskRow key={task.id} planner={planner} task={task} />
      ))}
    </>
  );
}

function TaskList({ planner }: PlannerProps) {
  return (
    <div
      role="region"
      aria-label="Tasks"
      tabIndex={0}
      style={{ overflow: "auto", blockSize: "100%" }}
    >
      <Table.Root>
        <Table.Head>
          <Table.Row>
            <Table.Header>Task</Table.Header>
            <Table.Header>Status</Table.Header>
            <Table.Header>Owner</Table.Header>
            <Table.Header>Dates</Table.Header>
            <Table.Header>Waits for</Table.Header>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          <TaskRows planner={planner} />
        </Table.Body>
      </Table.Root>
    </div>
  );
}

const cardDetails = (card: BoardTask) => (
  <Stack direction="row" align="center" gap="2">
    <Avatar name={card.owner} size="sm" />
    <Text size="sm" tone="muted">
      {datesOf(card)}
    </Text>
  </Stack>
);

function TaskBoard({ planner }: PlannerProps) {
  const tasks = useScreen(planner, planner.tasks);
  return (
    <Board
      aria-label="Tasks by status"
      style={wholeHeight}
      headingLevel={2}
      columns={columns}
      cards={tasks.map((entry) => ({ ...entry, column: entry.status }))}
      onCardPress={(card) => planner.open(card.id)}
      onCardsChange={planner.moveCard}
    >
      {cardDetails}
    </Board>
  );
}

const eventOf = ({ id, label, start, end, status }: PlanTask): ScheduledEvent => ({
  id,
  title: label,
  start: start!,
  end: end ?? start!,
  tone: tones[status],
});

function TaskCalendar({ planner }: PlannerProps) {
  const tasks = useScreen(planner, planner.tasks);
  return (
    <Scheduler
      aria-label="Tasks by day"
      style={wholeHeight}
      defaultView="month"
      views={monthOnly}
      now={now}
      defaultDate="2027-03-17"
      events={tasks.map(eventOf)}
      onEventsChange={planner.moveEvent}
    >
      {({ id }) => <EventFields planner={planner} id={id} />}
    </Scheduler>
  );
}

function Timeline({ planner }: PlannerProps) {
  return (
    <Gantt
      aria-label="Tasks along the time"
      style={wholeHeight}
      calendar={calendar}
      now={now}
      tasks={useScreen(planner, planner.tasks)}
      onTasksChange={planner.moveBar}
    >
      {({ id, status, owner }) => (
        <Fields planner={planner} id={id} status={status} owner={owner} />
      )}
    </Gantt>
  );
}

const viewParts = { List: TaskList, Board: TaskBoard, Calendar: TaskCalendar, Timeline };

function PlanView({ planner }: PlannerProps) {
  const region = useRef<HTMLDivElement>(null);
  const isEmpty = useScreen(planner, () => planner.tasks().length === 0);
  const View = viewParts[useScreen(planner, () => planner.get().view)];
  return (
    <div
      ref={region}
      role="region"
      aria-label="Plan"
      tabIndex={-1}
      style={{ flex: "1", minBlockSize: "20rem", outline: "none" }}
    >
      {isEmpty ? (
        <Empty.Root>
          <Empty.Title level={2}>No tasks yet</Empty.Title>
          <Empty.Description>Add the first one, then say what it waits for.</Empty.Description>
          <Empty.Actions>
            <Button
              onClick={() => {
                planner.addFirst();
                region.current?.focus();
              }}
            >
              Add a task
            </Button>
          </Empty.Actions>
        </Empty.Root>
      ) : (
        <View planner={planner} />
      )}
    </div>
  );
}

function ProjectTitle({ planner }: PlannerProps) {
  const project = useScreen(planner, () => planner.get().project);
  return (
    <Stack direction="row" align="center" gap="1">
      <Heading level={1} size="lg">
        {projects.find((entry) => entry.value === project)!.label}
      </Heading>
      <ScopeSwitcher
        compact
        label="Project"
        scopes={projects}
        value={project}
        onValueChange={planner.openProject}
      />
    </Stack>
  );
}

function TasksDone({ planner }: PlannerProps) {
  const done = useScreen(
    planner,
    () => planner.tasks().filter(({ status }) => status === "Done").length,
  );
  const total = useScreen(planner, () => planner.tasks().length);
  return (
    <Text tone="muted">
      {done} of {total} tasks done
    </Text>
  );
}

function ViewChoice({ planner }: PlannerProps) {
  const view = useScreen(planner, () => planner.get().view);
  return (
    <ToggleGroup
      aria-label="View"
      value={[view]}
      onValueChange={(value, details) => {
        const next = value.find((entry) => entry !== view);
        if (next) planner.setView(next as View);
        else details.cancel();
      }}
    >
      <>
        {views.map((entry) => (
          <Toggle key={entry} value={entry} variant="outline" size="sm">
            {entry}
          </Toggle>
        ))}
      </>
    </ToggleGroup>
  );
}

function OpenedTask({ planner }: PlannerProps) {
  const task = useScreen(planner, planner.openedTask);
  const waitsFor = useScreen(planner, () => task && planner.waitsFor(task, " and "));
  if (!task) return null;
  const { id, label, start, end, status, owner } = task;
  return (
    <>
      <Drawer.Header>
        <Drawer.Title>{label}</Drawer.Title>
        <Drawer.Description>
          {waitsFor ? `Waits for ${waitsFor}` : "Waits for nothing"}
        </Drawer.Description>
      </Drawer.Header>
      <Drawer.Body>
        <Stack gap="4">
          <Fields planner={planner} id={id} status={status} owner={owner} />
          <DatePicker
            label={end ? "Start" : "Date"}
            value={start!}
            onValueChange={(next, details) => {
              if (next && planner.move({ task: id, start: next }) !== "moved") details.cancel();
            }}
          />
          {end && (
            <DatePicker
              label="End"
              value={end}
              min={start!}
              onValueChange={(next, details) => {
                if (next && planner.move({ task: id, end: next }) !== "moved") details.cancel();
              }}
            />
          )}
        </Stack>
      </Drawer.Body>
    </>
  );
}

function TaskDrawer({ planner }: PlannerProps) {
  const isOpen = useScreen(planner, () => planner.get().opened !== null);
  return (
    <Drawer.Root open={isOpen} onOpenChange={planner.showDrawer}>
      <Drawer.Content>
        <OpenedTask planner={planner} />
      </Drawer.Content>
    </Drawer.Root>
  );
}

function MoveQuestion({ planner }: PlannerProps) {
  const isAsking = useScreen(planner, () => planner.get().asking);
  const followers = useScreen(planner, planner.followers);
  const asked = useScreen(planner, () => planner.labelOf(planner.get().asked?.task ?? ""));
  return (
    <AlertDialog.Root open={isAsking} onOpenChange={planner.setAsking}>
      <AlertDialog.Content>
        <AlertDialog.Title>Move {followers.length + 1} tasks?</AlertDialog.Title>
        <AlertDialog.Description>
          Linked tasks wait for {asked} and move with it.
        </AlertDialog.Description>
        <AlertDialog.Body>
          <ul style={{ margin: "0", paddingInlineStart: "var(--culmen-space-5)" }}>
            {followers.map(({ task, from, to }) => (
              <li key={task}>
                {planner.labelOf(task)}: {datesOf(from)} to {datesOf(to)}
              </li>
            ))}
          </ul>
        </AlertDialog.Body>
        <AlertDialog.Actions>
          <AlertDialog.Close variant="outline">Cancel</AlertDialog.Close>
          <AlertDialog.Close onClick={planner.confirm}>Move them</AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}

function ProjectPlanner({ view, tasks = launch }: { view: View; tasks?: PlanTask[] }) {
  const [planner] = useState(() => createPlanner(view, tasks));
  return (
    <AppShell.Root>
      <AppShell.Main
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--culmen-space-4)",
          boxSizing: "border-box",
          inlineSize: "100%",
          blockSize: "100dvh",
          padding: "var(--culmen-space-4)",
          overflow: "auto",
        }}
      >
        <Stack as="header" direction="row" align="center" justify="between" gap="3" wrap>
          <Stack gap="1">
            <ProjectTitle planner={planner} />
            <TasksDone planner={planner} />
          </Stack>
          <ViewChoice planner={planner} />
        </Stack>
        <PlanView planner={planner} />
      </AppShell.Main>
      <TaskDrawer planner={planner} />
      <MoveQuestion planner={planner} />
      <Toaster toaster={planner.toaster} />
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

export const PlannerCalendar: Story = {
  parameters: { screenshot: { width: 1280, height: 812 } },
  render: () => <ProjectPlanner view="Calendar" />,
};

export const PlannerEmpty: Story = {
  render: () => <ProjectPlanner view="Timeline" tasks={[]} />,
};
