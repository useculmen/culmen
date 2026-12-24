import "@culmen/css/app-shell.css";
import "@culmen/css/button.css";
import "@culmen/css/empty.css";
import "@culmen/css/heading.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/toast.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import { urlText } from "@culmen/core/url-state";
import { moonIcon, sunIcon } from "@culmen/icons";
import { AppShell } from "@culmen/solid/app-shell";
import { Button } from "@culmen/solid/button";
import { Empty } from "@culmen/solid/empty";
import { Heading } from "@culmen/solid/heading";
import { IconButton } from "@culmen/solid/icon-button";
import { Text } from "@culmen/solid/text";
import { ThemeProvider, useTheme } from "@culmen/solid/theme";
import { Toaster } from "@culmen/solid/toast";
import { Toggle } from "@culmen/solid/toggle";
import { ToggleGroup } from "@culmen/solid/toggle-group";
import { createUrlState } from "@culmen/solid/url-state";
import { createEffect, createSignal, For, Match, Show, Switch } from "solid-js";
import { firstWorkday, today } from "./plan/days.ts";
import { createPlanner, PlannerContext } from "./plan/planner.ts";
import { people } from "./plan/task.ts";
import { MoveQuestion } from "./task/move-question.tsx";
import { NewTaskDialog, type NewTask } from "./task/new-task.tsx";
import { TaskDrawer } from "./task/task-drawer.tsx";
import { BoardView } from "./views/board.tsx";
import { ListView } from "./views/list.tsx";
import { CalendarView, PeopleView } from "./views/schedule.tsx";
import { TimelineView } from "./views/timeline.tsx";

const views = ["timeline", "list", "board", "calendar", "people"] as const;

const labels = {
  timeline: "Timeline",
  list: "List",
  board: "Board",
  calendar: "Calendar",
  people: "People",
} as const satisfies Record<(typeof views)[number], string>;

function ThemeButton() {
  const { resolvedMode, setMode } = useTheme();
  const isDark = () => resolvedMode() === "dark";
  return (
    <IconButton
      icon={isDark() ? sunIcon : moonIcon}
      variant="ghost"
      aria-label={isDark() ? "Use light mode" : "Use dark mode"}
      onClick={() => setMode(isDark() ? "light" : "dark")}
    />
  );
}

function ProjectPlanner() {
  const planner = createPlanner();
  const [address, setView] = createUrlState("view", urlText("timeline"), { history: "push" });
  const [openId, setOpenId] = createUrlState("task", urlText());
  const [draft, setDraft] = createSignal<NewTask | null>(null);
  let heading!: HTMLHeadingElement;
  let lastInView: HTMLElement | undefined;

  const view = () => views.find((name) => name === address()) ?? "timeline";
  const done = () => planner.tasks().filter(({ status }) => status === "Done").length;
  const addToday = () => {
    const start = firstWorkday(today());
    setDraft({ start, end: start, owner: people[0]!.id });
  };

  createEffect(
    () => openId() !== null && !planner.find(openId()),
    (isMissing) => {
      if (isMissing) setOpenId(null);
    },
  );

  return (
    <PlannerContext value={planner}>
      <AppShell.Root>
        <div class="page">
          <header class="bar">
            <div class="grow">
              <Heading
                ref={(element: HTMLHeadingElement) => (heading = element)}
                level={1}
                size="lg"
                tabindex="-1"
              >
                Website launch
              </Heading>
              <Text size="sm" tone="muted">
                {`${done()} of ${planner.tasks().length} tasks done`}
              </Text>
            </div>
            <Button startIcon="add" size="sm" onClick={addToday}>
              Add task
            </Button>
            <ThemeButton />
            <ToggleGroup
              class="views"
              aria-label="View"
              deselectable={false}
              value={[view()]}
              onValueChange={([next]: string[]) => setView(next!)}
            >
              <For each={views}>
                {(name) => (
                  <Toggle value={name} variant="outline" size="sm">
                    {labels[name]}
                  </Toggle>
                )}
              </For>
            </ToggleGroup>
          </header>
          <AppShell.Main
            class="view"
            onFocusIn={({ target }) => {
              if (target instanceof HTMLElement && !target.closest('[role="dialog"]'))
                lastInView = target;
            }}
          >
            <Show
              when={planner.tasks().length > 0}
              fallback={
                <Empty.Root>
                  <Empty.Title level={2}>No tasks yet</Empty.Title>
                  <Empty.Description>
                    Add the first one, then say what waits for it.
                  </Empty.Description>
                </Empty.Root>
              }
            >
              <Switch>
                <Match when={view() === "timeline"}>
                  <TimelineView onOpen={setOpenId} />
                </Match>
                <Match when={view() === "list"}>
                  <ListView onOpen={setOpenId} />
                </Match>
                <Match when={view() === "board"}>
                  <BoardView onOpen={setOpenId} />
                </Match>
                <Match when={view() === "calendar"}>
                  <CalendarView onOpen={setOpenId} onAdd={setDraft} />
                </Match>
                <Match when={view() === "people"}>
                  <PeopleView onOpen={setOpenId} onAdd={setDraft} />
                </Match>
              </Switch>
            </Show>
          </AppShell.Main>
        </div>
        <TaskDrawer
          task={planner.find(openId())}
          onClose={() => setOpenId(null)}
          focusAfter={() => (lastInView?.isConnected ? lastInView : heading)}
        />
        <NewTaskDialog draft={draft()} onClose={() => setDraft(null)} />
        <MoveQuestion />
        <Toaster toaster={planner.toaster} />
      </AppShell.Root>
    </PlannerContext>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ProjectPlanner />
    </ThemeProvider>
  );
}
