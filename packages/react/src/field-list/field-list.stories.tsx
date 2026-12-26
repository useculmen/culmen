import "@culmen/css/field-list.css";
import "@culmen/css/native-select.css";
import "@culmen/css/text-field.css";
import spec from "@culmen/core/specs/field-list";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import { NativeSelect } from "../native-select/native-select.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { FieldList } from "./field-list.tsx";
import type { FieldListProps } from "./types.ts";

const cities: Record<string, string> = { a: "Pune", b: "Nashik", c: "Mumbai" };

function Stops(args: FieldListProps) {
  const [stops, setStops] = useState(args.rows);
  const [added, setAdded] = useState(1);
  const without = (id: string) => stops.filter((stop) => stop !== id);
  return (
    <div style={{ inlineSize: "min(36rem, calc(100vw - 2rem))" }}>
      <FieldList
        {...args}
        rows={stops}
        onAdd={() => {
          args.onAdd();
          setAdded(added + 1);
          setStops([...stops, `new-${added}`]);
        }}
        onRemove={(id) => {
          args.onRemove(id);
          setStops(without(id));
        }}
        onMove={(id, to) => {
          args.onMove(id, to);
          setStops(without(id).toSpliced(to, 0, id));
        }}
      />
    </div>
  );
}

const meta = {
  title: "Components/Forms/FieldList",
  component: FieldList,
  parameters: { spec, screenshot: { width: 640, height: 620 } },
  args: {
    label: "Stops",
    description: "The driver visits them in this order.",
    addLabel: "Add stop",
    rows: ["a", "b", "c"],
    rowLabel: (index) => `Stop ${index + 1}`,
    onAdd: fn(),
    onRemove: fn(),
    onMove: fn(),
    children: (id) => (
      <>
        <TextField label="City" name="city" defaultValue={cities[id] ?? ""} />
        <NativeSelect label="Stay" name="stay" items={["No stop", "One hour", "Overnight"]} />
      </>
    ),
  },
  render: (args) => <Stops {...args} />,
} satisfies Meta<typeof FieldList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = { parameters: { phoneHeight: 820 } };

export const Empty: Story = {
  args: { rows: [], error: "Add at least one stop." },
  parameters: { screenshot: { width: 640, height: 200 } },
};

export const Full: Story = {
  args: { description: "Up to three stops.", max: 3, error: "Two stops are in the same city." },
};

export const Disabled: Story = { args: { disabled: true } };

export const LongLabels: Story = {
  args: {
    label: "Places where the driver stops to pick up or hand over parcels on the way to the depot",
    rows: ["a", "b"],
    rowLabel: (index) =>
      `Stop ${index + 1} of the morning round through the old town and the harbour district`,
    addLabel: "Add another stop to the morning round through the old town",
  },
};
