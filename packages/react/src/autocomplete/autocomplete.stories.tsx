import "@culmen/css/autocomplete.css";
import spec from "@culmen/core/specs/autocomplete";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Autocomplete } from "./autocomplete.tsx";

const meta = {
  title: "Components/Forms/Autocomplete",
  component: Autocomplete,
  parameters: { spec },
  args: {
    label: "Job title",
    description: "Pick a suggestion or type your own.",
    placeholder: "Product designer",
    items: ["Account manager", "Data analyst", "Designer", "Developer", "Product manager"],
  },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "20rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Autocomplete>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Filled: Story = { args: { defaultValue: "Head of tea" } };

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <Autocomplete key={size} {...args} size={size} label={size} description={undefined} />
      ))}
    </div>
  ),
};

const streets = ["Canal Street", "Church Street", "Harbour Road", "High Street", "Station Road"];

const searchStreets = async (text: string, { signal }: { signal: AbortSignal }) => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  signal.throwIfAborted();
  return streets.filter((street) => street.toLowerCase().includes(text.toLowerCase()));
};

export const ServerSearch: Story = {
  render: () => (
    <Autocomplete
      label="Street"
      description="Searches the address register."
      search={searchStreets}
    />
  ),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Enter a job title." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "Designer" } };
