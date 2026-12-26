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
import type {
  ScheduleChangeDetails,
  ScheduledEvent,
  SchedulerView,
} from "@culmen/core/engines/time";
import { useState, useSyncExternalStore } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppShell } from "../app-shell/index.ts";
import { Avatar } from "../avatar/index.ts";
import { Button } from "../button/button.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { Dialog } from "../dialog/index.ts";
import { Heading } from "../heading/heading.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { ResourceTimeline } from "../resource-timeline/resource-timeline.tsx";
import { Scheduler } from "../scheduler/scheduler.tsx";
import { SegmentedControl } from "../segmented-control/index.ts";
import { Stack } from "../stack/stack.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { Text } from "../text/text.tsx";
import { TimeField } from "../time-field/time-field.tsx";
import { createToaster, Toaster, undoAction } from "../toast/index.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import { createScreenStore, useScreen } from "./screen-store.ts";

interface CalendarState {
  events: ScheduledEvent[];
  layout: Layout;
  view: SchedulerView | null;
  date: string;
  person: string;
  draft: Draft | null;
  draftCount: number;
  adding: boolean;
  problem: string;
}

const createCalendar = (layout: Layout) => {
  const toaster = createToaster();
  const { get, set, subscribe } = createScreenStore<CalendarState>({
    events: firstEvents,
    layout,
    view: null,
    date: "2027-03-23",
    person: "",
    draft: null,
    draftCount: 0,
    adding: false,
    problem: "",
  });

  const start = (draft: Draft) =>
    set({ problem: "", draft, draftCount: get().draftCount + 1, adding: true });

  const save = (events: ScheduledEvent[], message: string) => {
    const before = get().events;
    set({ events });
    toaster.success(message, {
      id: "saved",
      action: undoAction({ label: "Undo", onAction: () => set({ events: before }) }),
    });
  };

  return {
    toaster,
    get,
    subscribe,
    start,
    startToday: () => {
      const { date } = get();
      start({ start: `${date}T09:00`, end: `${date}T10:00` });
    },
    setLayout: (next: Layout) => set({ layout: next }),
    setView: (view: SchedulerView) => set({ view }),
    setDate: (date: string) => set({ date }),
    setPerson: (person: string) => set({ person }),
    setAdding: (adding: boolean) => set({ adding }),
    move: (_shown: ScheduledEvent[], { move: { event, to } }: ScheduleChangeDetails) => {
      const { events } = get();
      const moved = events.find(({ id }) => id === event)!;
      save(
        events.map((entry) => (entry.id === event ? { ...entry, ...to } : entry)),
        `Moved ${moved.title}`,
      );
    },
    add: (form: HTMLFormElement) => {
      const { events } = get();
      const data = new FormData(form);
      const field = (name: string) => String(data.get(name) ?? "");
      const [day, from, to, last] = [field("date"), field("from"), field("to"), field("last")];
      const timed = data.has("from");
      if (!day || (timed ? !from || !to : !last))
        return set({ problem: "Fill in every date and time." });
      const until = to === "00:00" ? nextDay(day) : day;
      if (timed ? until === day && to <= from : last < day)
        return set({ problem: "The event has to end after it starts." });
      const times = timed
        ? { start: `${day}T${from}`, end: `${until}T${to}` }
        : { start: day, end: last };
      const resource = field("person");
      const title = field("title").trim();
      save(
        [
          ...events,
          {
            id: `event-${events.length + 1}`,
            title,
            ...times,
            ...(resource !== "" && { resource }),
          },
        ],
        `Added ${title}`,
      );
      set({ date: day, adding: false });
    },
  };
};

interface CalendarProps {
  calendar: ReturnType<typeof createCalendar>;
}

const people = team.map(({ id, label }) => ({ value: id, label }));
const everyone = [{ value: "", label: "Everyone" }, ...people];
const assignable = [{ value: "", label: "Not assigned" }, ...people];

const wholeHeight = { blockSize: "100%" };

function PersonFilter({ calendar }: CalendarProps) {
  return (
    <NativeSelect
      size="sm"
      label={<VisuallyHidden>Person</VisuallyHidden>}
      items={everyone}
      value={useScreen(calendar, () => calendar.get().person)}
      onValueChange={calendar.setPerson}
    />
  );
}

function LayoutChoice({ calendar }: CalendarProps) {
  const layout = useScreen(calendar, () => calendar.get().layout);
  return (
    <SegmentedControl
      label="Layout"
      labelHidden
      size="sm"
      items={layouts}
      value={layout}
      onValueChange={(next) => calendar.setLayout(next as Layout)}
    />
  );
}

const narrowQuery = "(width < 40rem)";

const watchNarrow = (listener: () => void) => {
  const query = matchMedia(narrowQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};

const isNarrow = () => matchMedia(narrowQuery).matches;

const isNarrowOnServer = () => false;

function useView({ calendar }: CalendarProps): SchedulerView {
  const narrow = useSyncExternalStore(watchNarrow, isNarrow, isNarrowOnServer);
  const chosen = useScreen(calendar, () => calendar.get().view);
  return chosen ?? (narrow ? "agenda" : "week");
}

function useShownEvents({ calendar }: CalendarProps) {
  const events = useScreen(calendar, () => calendar.get().events);
  const person = useScreen(calendar, () => calendar.get().person);
  const date = useScreen(calendar, () => calendar.get().date);
  return {
    onViewChange: calendar.setView,
    date,
    onDateChange: calendar.setDate,
    now,
    events: person === "" ? events : events.filter(({ resource }) => resource === person),
    onEventsChange: calendar.move,
    onSlotSelect: calendar.start,
    style: wholeHeight,
  };
}

const personOf = ({ resource }: ScheduledEvent) => nameOf(resource);

function EventsByDay({ calendar }: CalendarProps) {
  return (
    <Scheduler aria-label="Events" {...useShownEvents({ calendar })} view={useView({ calendar })}>
      {personOf}
    </Scheduler>
  );
}

const personRow = ({ label }: (typeof team)[number]) => (
  <>
    <Avatar name={label} size="sm" aria-hidden="true" />
    {label}
  </>
);

function EventsByPerson({ calendar }: CalendarProps) {
  const person = useScreen(calendar, () => calendar.get().person);
  const view = useView({ calendar });
  return (
    <ResourceTimeline
      aria-label="Events by person"
      {...useShownEvents({ calendar })}
      view={view === "agenda" ? "week" : view}
      resources={person === "" ? team : team.filter(({ id }) => id === person)}
      resourceLabel="Team"
      resourceContent={personRow}
    />
  );
}

function Events({ calendar }: CalendarProps) {
  const layout = useScreen(calendar, () => calendar.get().layout);
  return layout === "People" ? (
    <EventsByPerson calendar={calendar} />
  ) : (
    <EventsByDay calendar={calendar} />
  );
}

function Problem({ calendar }: CalendarProps) {
  const problem = useScreen(calendar, () => calendar.get().problem);
  return (
    <div role="alert">
      {problem && (
        <Text size="sm" tone="danger">
          {problem}
        </Text>
      )}
    </div>
  );
}

function EventForm({ calendar, slot }: CalendarProps & { slot: Draft }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        calendar.add(event.currentTarget);
      }}
    >
      <Dialog.Body>
        <TextField label="Title" name="title" pattern=".*\S.*" required />
        <NativeSelect
          label="Person"
          name="person"
          items={assignable}
          defaultValue={slot.resource ?? calendar.get().person}
        />
        {slot.start.includes("T") ? (
          <>
            <DatePicker label="Date" name="date" defaultValue={slot.start.slice(0, 10)} />
            <Stack direction="row" gap="3" wrap>
              <TimeField label="From" name="from" defaultValue={slot.start.slice(11)} />
              <TimeField label="To" name="to" defaultValue={slot.end.slice(11)} />
            </Stack>
          </>
        ) : (
          <>
            <DatePicker label="First day" name="date" defaultValue={slot.start} />
            <DatePicker label="Last day" name="last" defaultValue={slot.end} />
          </>
        )}
        <Problem calendar={calendar} />
      </Dialog.Body>
      <Dialog.Actions>
        <Dialog.Close variant="outline">Cancel</Dialog.Close>
        <Button type="submit">Add event</Button>
      </Dialog.Actions>
    </form>
  );
}

function NewEvent({ calendar }: CalendarProps) {
  const adding = useScreen(calendar, () => calendar.get().adding);
  const slot = useScreen(calendar, () => calendar.get().draft);
  const count = useScreen(calendar, () => calendar.get().draftCount);
  return (
    <Dialog.Root open={adding} onOpenChange={calendar.setAdding}>
      <Dialog.Content size="sm">
        <Dialog.Title>New event</Dialog.Title>
        <Dialog.Description>Leave the person out to assign it later.</Dialog.Description>
        {slot && <EventForm key={count} calendar={calendar} slot={slot} />}
      </Dialog.Content>
    </Dialog.Root>
  );
}

function TeamCalendar({ layout }: { layout: Layout }) {
  const [calendar] = useState(() => createCalendar(layout));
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
          <Heading level={1} size="lg">
            Team calendar
          </Heading>
          <Stack direction="row" align="end" gap="2" wrap>
            <PersonFilter calendar={calendar} />
            <LayoutChoice calendar={calendar} />
            <Button size="sm" startIcon="add" onClick={calendar.startToday}>
              Add event
            </Button>
          </Stack>
        </Stack>
        <div style={{ flex: "1", minBlockSize: "20rem" }}>
          <Events calendar={calendar} />
        </div>
      </AppShell.Main>
      <NewEvent calendar={calendar} />
      <Toaster toaster={calendar.toaster} />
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
