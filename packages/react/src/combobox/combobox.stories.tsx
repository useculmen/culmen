import "@culmen/css/field.css";
import "@culmen/css/combobox.css";
import spec from "@culmen/core/specs/combobox";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Combobox } from "./combobox.tsx";

const meta = {
  title: "Components/Forms/Combobox",
  component: Combobox,
  parameters: { spec },
  args: {
    label: "Country",
    description: "Where the invoice is sent.",
    placeholder: "Search countries",
    items: [
      { value: "nl", label: "Netherlands" },
      { value: "nz", label: "New Zealand", disabled: true },
      { value: "ni", label: "Nicaragua" },
      { value: "no", label: "Norway" },
      { value: "pe", label: "Peru" },
      { value: "pt", label: "Portugal" },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "20rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Combobox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <Combobox key={size} {...args} size={size} label={size} />
      ))}
    </div>
  ),
};

export const Selected: Story = { args: { defaultValue: "no" } };

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose the country for the invoice." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "pe" } };

const labels = [
  { value: "bug", label: "Bug", group: "Type" },
  { value: "feature", label: "Feature", group: "Type" },
  { value: "docs", label: "Documentation", group: "Type" },
  { value: "low", label: "Low priority", group: "Priority" },
  { value: "high", label: "High priority", group: "Priority" },
];

export const Multiple: Story = {
  render: () => (
    <Combobox
      multiple
      label="Labels"
      description="Used to filter the issue list."
      placeholder="Add a label"
      items={labels}
      defaultValue={["bug", "docs", "high"]}
    />
  ),
};

export const Groups: Story = {
  render: () => <Combobox label="Label" placeholder="Search labels" items={labels} />,
};

const people = ["Ada Lovelace", "Alan Turing", "Grace Hopper", "Katherine Johnson"];

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 500));

const searchPeople = async (text: string, { signal }: { signal: AbortSignal }) => {
  await wait();
  signal.throwIfAborted();
  return people.filter((name) => name.toLowerCase().includes(text.toLowerCase()));
};

export const ServerSearch: Story = {
  render: () => (
    <Combobox
      label="Reviewer"
      description="Searches everyone in the company."
      placeholder="Search people"
      items={people.slice(0, 2)}
      search={searchPeople}
    />
  ),
};

function LabelsWithCreate() {
  const [items, setItems] = useState(["Bug", "Feature"]);
  return (
    <Combobox
      multiple
      label="Labels"
      description="Type a new name to create a label."
      items={items}
      onCreate={async (text) => {
        await wait();
        setItems((current) => [...current, text]);
        return text;
      }}
    />
  );
}

export const Create: Story = { render: () => <LabelsWithCreate /> };
