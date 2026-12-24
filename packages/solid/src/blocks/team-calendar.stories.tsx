import "@culmen/css/app-shell.css";
import "@culmen/css/avatar.css";
import "@culmen/css/button.css";
import "@culmen/css/date-picker.css";
import "@culmen/css/dialog.css";
import "@culmen/css/heading.css";
import "@culmen/css/native-select.css";
import "@culmen/css/resource-timeline.css";
import "@culmen/css/scheduler.css";
import "@culmen/css/stack.css";
import "@culmen/css/text-field.css";
import "@culmen/css/text.css";
import "@culmen/css/time-field.css";
import "@culmen/css/toast.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import "@culmen/css/visually-hidden.css";
import type { ScheduleChangeDetails, ScheduledEvent } from "@culmen/core/engines/time";
import { createMemo, createSignal, For, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppShell } from "../app-shell/app-shell.tsx";
import { Avatar } from "../avatar/avatar.tsx";
import { Button } from "../button/button.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Heading } from "../heading/heading.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { ResourceTimeline } from "../resource-timeline/resource-timeline.tsx";
import { Scheduler, type ScheduleView } from "../scheduler/scheduler.tsx";
import { Stack } from "../stack/stack.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { Text } from "../text/text.tsx";
import { TimeField } from "../time-field/time-field.tsx";
import { createToaster, Toaster, undoAction } from "../toast/toast.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";

import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

const team = [
  { id: "ada", label: "Ada Okafor" },
  { id: "omar", label: "Omar Haddad" },
  { id: "mona", label: "Mona Castillo" },
  { id: "yuki", label: "Yuki Tanaka" },
];

const at = (
  id: string,
  title: string,
  day: number,
  from: string,
  to: string,
  resource?: string,
): ScheduledEvent => ({
  id,
  title,
  start: `2027-03-${day}T${from}`,
  end: `2027-03-${day}T${to}`,
  ...(resource !== undefined && { resource }),
});

const firstEvents: ScheduledEvent[] = [
  at("standup", "Standup", 22, "09:00", "09:30", "ada"),
  at("interview", "Interview", 22, "13:00", "14:00", "omar"),
  at("review", "Design review", 23, "10:00", "11:30", "mona"),
  at("support", "Support shift", 23, "09:00", "13:00", "omar"),
  at("call", "Customer call", 24, "15:00", "16:00", "ada"),
  at("late", "Support shift", 25, "13:00", "17:00"),
  {
    id: "holiday",
    title: "Holiday",
    start: "2027-03-24",
    end: "2027-03-26",
    resource: "yuki",
    tone: "success",
  },
];

const layouts = ["Calendar", "People"] as const;

type Layout = (typeof layouts)[number];

interface Draft {
  start: string;
  end: string;
  resource?: string;
}

const now = "2027-03-23T10:20";

const nextDay = (day: string) => new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10);

function TeamCalendar(props: { layout: Layout }) {
  const toaster = createToaster();
  const [events, setEvents] = createSignal(firstEvents);
  const [layout, setLayout] = createSignal<Layout>(untrack(() => props.layout));
  const [view, setView] = createSignal<ScheduleView>("week");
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
  const nameOf = (id: string | undefined) =>
    team.find((entry) => entry.id === id)?.label ?? "Not assigned";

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
    get view() {
      return view();
    },
    onViewChange: setView,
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
            <ToggleGroup
              aria-label="Layout"
              value={[layout()]}
              onValueChange={(value, details) => {
                const next = value.find((entry) => entry !== layout());
                if (next) setLayout(next as Layout);
                else details.cancel();
              }}
            >
              <For each={layouts}>
                {(entry) => (
                  <Toggle value={entry} variant="outline" size="sm">
                    {entry}
                  </Toggle>
                )}
              </For>
            </ToggleGroup>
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
              <Scheduler aria-label="Events" {...shared} events={shown()}>
                {(event) => nameOf(event.resource)}
              </Scheduler>
            }
          >
            <ResourceTimeline
              aria-label="Events by person"
              {...shared}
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
  parameters: { phoneHeight: 720 },
  render: () => <TeamCalendar layout="Calendar" />,
};

export const TeamCalendarPeople: Story = { render: () => <TeamCalendar layout="People" /> };
