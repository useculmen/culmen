import "@culmen/css/field.css";
import "@culmen/css/combobox.css";
import spec from "@culmen/core/specs/combobox";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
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
  decorators: [(Story) => <div style={{ "inline-size": "20rem" }}>{Story()}</div>],
} satisfies Meta<typeof Combobox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      <For each={spec.props.size.type}>
        {(size) => <Combobox {...args} size={size} label={size} />}
      </For>
    </div>
  ),
};

export const Selected: Story = { args: { defaultValue: "no" } };

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose the country for the invoice." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "pe" } };
