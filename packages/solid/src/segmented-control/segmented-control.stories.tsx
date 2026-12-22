import "@culmen/css/segmented-control.css";
import spec from "@culmen/core/specs/segmented-control";
import { calendarIcon, kanbanIcon, listIcon } from "@culmen/icons";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { SegmentedControl } from "./segmented-control.tsx";

const meta = {
  title: "Components/Forms/SegmentedControl",
  component: SegmentedControl,
  parameters: { spec },
  args: {
    label: "Billing period",
    description: "Yearly saves two months.",
    items: ["Monthly", "Yearly"],
    defaultValue: "Monthly",
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const ViewSwitcher: Story = {
  render: () => (
    <SegmentedControl
      label="View"
      labelHidden
      defaultValue="board"
      items={[
        { value: "list", label: "List", icon: listIcon },
        { value: "board", label: "Board", icon: kanbanIcon },
        { value: "calendar", label: "Calendar", icon: calendarIcon },
      ]}
    />
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      <For each={spec.props.size.type}>
        {(size) => <SegmentedControl {...args} size={size} label={size} description={undefined} />}
      </For>
    </div>
  ),
};

export const LongLabels: Story = {
  render: () => (
    <div style={{ "inline-size": "18rem" }}>
      <SegmentedControl
        label="Notify me"
        defaultValue="mentions"
        items={[
          { value: "all", label: "Every message" },
          { value: "mentions", label: "Mentions and replies" },
          { value: "none", label: "Never" },
        ]}
      />
    </div>
  ),
};

export const Invalid: Story = {
  args: { defaultValue: null, invalid: true, required: true, error: "Choose a billing period." },
};

export const Disabled: Story = {
  args: {
    items: ["Monthly", { value: "yearly", label: "Yearly", disabled: true }, "Lifetime"],
  },
};
