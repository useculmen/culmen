import "@culmen/css/app-shell.css";
import "@culmen/css/avatar.css";
import "@culmen/css/button.css";
import "@culmen/css/date-picker.css";
import "@culmen/css/dialog.css";
import "@culmen/css/heading.css";
import "@culmen/css/native-select.css";
import "@culmen/css/resource-timeline.css";
import "@culmen/css/scheduler.css";
import "@culmen/css/segmented-control.css";
import "@culmen/css/stack.css";
import "@culmen/css/text-field.css";
import "@culmen/css/text.css";
import "@culmen/css/time-field.css";
import "@culmen/css/toast.css";
import "@culmen/css/visually-hidden.css";
import {
  firstEvents,
  layouts,
  nameOf,
  nextDay,
  now,
  team,
  type Draft,
  type Layout,
} from "@culmen/conformance/samples/team-calendar";
import type { ScheduleChangeDetails, ScheduledEvent } from "@culmen/core/engines/time";
import { createMemo, createSignal, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppShell } from "../app-shell/app-shell.tsx";
import { Avatar } from "../avatar/avatar.tsx";
import { Button } from "../button/button.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Heading } from "../heading/heading.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { ResourceTimeline } from "../resource-timeline/resource-timeline.tsx";
import { Scheduler, type SchedulerView } from "../scheduler/scheduler.tsx";
import { SegmentedControl } from "../segmented-control/segmented-control.tsx";
import { Stack } from "../stack/stack.tsx";
import { createNarrow } from "../story-support/narrow.ts";
import { TextField } from "../text-field/text-field.tsx";
import { Text } from "../text/text.tsx";
import { TimeField } from "../time-field/time-field.tsx";
import { createToaster, Toaster, undoAction } from "../toast/toast.tsx";

import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

function TeamCalendar(props: { layout: Layout }) {
  const toaster = createToaster();
  const [events, setEvents] = createSignal(firstEvents);
  const [layout, setLayout] = createSignal<Layout>(untrack(() => props.layout));
  const narrow = createNarrow("40rem");
  const [chosenView, setChosenView] = createSignal<SchedulerView | null>(null);
  const view = () => chosenView() ?? (narrow() ? "agenda" : "week");
  const peopleView = () => {
    const current = view();
    return current === "agenda" ? "week" : current;
  };
  const [date, setDate] = createSignal("2027-03-23");
  const [person, setPerson] = createSignal("");
  const [draft, setDraft] = createSignal<Draft | null>(null);
  const [adding, setAdding] = createSignal(false);
  const [problem, setProblem] = createSignal("");
  const start = (slot: Draft) => {
    setProblem("");
    setDraft(slot);
    setAdding(true);
  };
  const shown = createMemo(() =>
    person() === "" ? events() : events().filter(({ resource }) => resource === person()),
  );

  const save = (next: ScheduledEvent[], message: string) => {
    const before = events();
    setEvents(next);
    toaster.success(message, {
      id: "saved",
      action: undoAction({ label: "Undo", onAction: () => setEvents(before) }),
    });
  };
  const move = (_shown: ScheduledEvent[], { move: { event, to } }: ScheduleChangeDetails) => {
    const moved = events().find(({ id }) => id === event)!;
    save(
      events().map((entry) => (entry.id === event ? { ...entry, ...to } : entry)),
      `Moved ${moved.title}`,
    );
  };
  const add = (form: HTMLFormElement) => {
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name) ?? "");
    const [day, from, to, last] = [field("date"), field("from"), field("to"), field("last")];
    const timed = data.has("from");
    if (!day || (timed ? !from || !to : !last)) {
      setProblem("Fill in every date and time.");
      return;
    }
    const until = to === "00:00" ? nextDay(day) : day;
    if (timed ? until === day && to <= from : last < day) {
      setProblem("The event has to end after it starts.");
      return;
    }
    const times = timed
      ? { start: `${day}T${from}`, end: `${until}T${to}` }
      : { start: day, end: last };
    const resource = field("person");
    const title = field("title").trim();
    save(
      [
        ...events(),
        {
          id: `event-${events().length + 1}`,
          title,
          ...times,
          ...(resource !== "" && { resource }),
        },
      ],
      `Added ${title}`,
    );
    setDate(day);
    setAdding(false);
  };

  const shared = {
    get date() {
      return date();
    },
    onDateChange: setDate,
    now,
    onEventsChange: move,
    onSlotSelect: (slot: Draft) => start(slot),
    style: { "block-size": "100%" },
  };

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
          <Heading level={1} size="lg">
            Team calendar
          </Heading>
          <Stack direction="row" align="end" gap="2" wrap>
            <NativeSelect
              size="sm"
              label={<VisuallyHidden>Person</VisuallyHidden>}
              items={[
                { value: "", label: "Everyone" },
                ...team.map(({ id, label }) => ({ value: id, label })),
              ]}
              value={person()}
              onValueChange={setPerson}
            />
            <SegmentedControl
              label="Layout"
              labelHidden
              size="sm"
              items={layouts}
              value={layout()}
              onValueChange={(next) => setLayout(next as Layout)}
            />
            <Button
              size="sm"
              startIcon="add"
              onClick={() => start({ start: `${date()}T09:00`, end: `${date()}T10:00` })}
            >
              Add event
            </Button>
          </Stack>
        </Stack>
        <div style={{ flex: "1", "min-block-size": "20rem" }}>
          <Show
            when={layout() === "People"}
            fallback={
              <Scheduler
                aria-label="Events"
                {...shared}
                view={view()}
                onViewChange={(next) => setChosenView(next)}
                events={shown()}
              >
                {(event) => nameOf(event.resource)}
              </Scheduler>
            }
          >
            <ResourceTimeline
              aria-label="Events by person"
              {...shared}
              view={peopleView()}
              onViewChange={(next) => setChosenView(next)}
              events={shown()}
              resources={person() === "" ? team : team.filter(({ id }) => id === person())}
              resourceLabel="Team"
              resourceContent={(entry) => (
                <>
                  <Avatar name={entry.label} size="sm" aria-hidden="true" />
                  {entry.label}
                </>
              )}
            />
          </Show>
        </div>
      </AppShell.Main>
      <Dialog.Root open={adding()} onOpenChange={setAdding}>
        <Dialog.Content size="sm">
          <Dialog.Title>New event</Dialog.Title>
          <Dialog.Description>Leave the person out to assign it later.</Dialog.Description>
          <Show when={draft()} keyed>
            {(slot) => (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  add(event.currentTarget);
                }}
              >
                <Dialog.Body>
                  <TextField label="Title" name="title" pattern=".*\S.*" required />
                  <NativeSelect
                    label="Person"
                    name="person"
                    items={[
                      { value: "", label: "Not assigned" },
                      ...team.map(({ id, label }) => ({ value: id, label })),
                    ]}
                    defaultValue={slot.resource ?? person()}
                  />
                  <Show
                    when={slot.start.includes("T")}
                    fallback={
                      <>
                        <DatePicker label="First day" name="date" defaultValue={slot.start} />
                        <DatePicker label="Last day" name="last" defaultValue={slot.end} />
                      </>
                    }
                  >
                    <DatePicker label="Date" name="date" defaultValue={slot.start.slice(0, 10)} />
                    <Stack direction="row" gap="3" wrap>
                      <TimeField label="From" name="from" defaultValue={slot.start.slice(11)} />
                      <TimeField label="To" name="to" defaultValue={slot.end.slice(11)} />
                    </Stack>
                  </Show>
                  <div role="alert">
                    <Show when={problem()}>
                      <Text size="sm" tone="danger">
                        {problem()}
                      </Text>
                    </Show>
                  </div>
                </Dialog.Body>
                <Dialog.Actions>
                  <Dialog.Close variant="outline">Cancel</Dialog.Close>
                  <Button type="submit">Add event</Button>
                </Dialog.Actions>
              </form>
            )}
          </Show>
        </Dialog.Content>
      </Dialog.Root>
      <Toaster toaster={toaster} />
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Team calendar",
  parameters: {
    screenshot: { width: 1280, height: 720 },
    layout: "fullscreen",
    docs: { story: { height: "46rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const TeamCalendarWeek: Story = {
  parameters: { phoneHeight: 720, screenshot: { width: 1280, height: 892 } },
  render: () => <TeamCalendar layout="Calendar" />,
};

export const TeamCalendarPeople: Story = { render: () => <TeamCalendar layout="People" /> };
