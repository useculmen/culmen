import "@culmen/css/filter-bar.css";
import spec from "@culmen/core/specs/filter-bar";
import { matchesFilters, type FilterField, type GridFilter } from "@culmen/core/filter";
import { createMemo, createSignal, untrack } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withIcons } from "../story-support/icons.tsx";
import { FilterBar, type FilterBarProps } from "./filter-bar.tsx";

const fields: FilterField[] = [
  { key: "status", label: "Status", options: ["In progress", "Todo", "Backlog", "Done"] },
  { key: "assignee", label: "Assignee", options: ["Ada Okafor", "Grace Lin", "Omar Haddad"] },
  { key: "points", label: "Points", type: "number" },
  { key: "due", label: "Due", type: "date" },
  { key: "title", label: "Title", type: "text" },
];

const issues: Record<string, unknown>[] = [
  { status: "Todo", assignee: "Ada Okafor", points: 3, due: "2026-10-22", title: "Retry uploads" },
  { status: "Done", assignee: "Grace Lin", points: 5, due: "2026-10-12", title: "Export the log" },
  { status: "Todo", assignee: "Grace Lin", points: 8, due: "2026-11-02", title: "Sidebar focus" },
  { status: "Backlog", assignee: "Omar Haddad", points: 1, due: null, title: "Rename a view" },
];

function Example(props: FilterBarProps) {
  const [filters, setFilters] = createSignal<readonly GridFilter[]>(
    untrack(() => props.defaultFilters ?? []),
  );
  const count = createMemo(
    () => issues.filter((issue) => matchesFilters((key) => issue[key], filters())).length,
  );
  return (
    <div style={{ "inline-size": "44rem" }}>
      <FilterBar
        {...props}
        filters={filters()}
        onFiltersChange={(next, details) => {
          setFilters(next);
          props.onFiltersChange?.(next, details);
        }}
        resultCount={count()}
      />
    </div>
  );
}

const meta = {
  title: "Components/Data display/FilterBar",
  component: FilterBar,
  decorators: [withIcons],
  parameters: { spec, screenshot: { width: 800, height: 200 } },
  args: { fields, onFiltersChange: fn() },
  render: (args) => <Example {...args} />,
} satisfies Meta<typeof FilterBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: {
    fields: fields.slice(0, 3),
    defaultFilters: [{ key: "status", operator: "is", values: ["Todo", "Done"] }],
  },
};

export const NoFilters: Story = {};

export const EveryFieldType: Story = {
  args: {
    defaultFilters: [
      { key: "status", operator: "is-not", values: ["Backlog", "Done", "In progress"] },
      { key: "points", operator: "between", values: ["2", "8"] },
      { key: "due", operator: "at-least", values: ["2026-10-20"] },
      { key: "title", operator: "contains", values: ["focus"] },
    ],
  },
};
