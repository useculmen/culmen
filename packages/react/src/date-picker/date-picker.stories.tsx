import "@culmen/css/button.css";
import "@culmen/css/field.css";
import "@culmen/css/calendar.css";
import "@culmen/css/date-picker.css";
import spec from "@culmen/core/specs/date-picker";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DatePicker } from "./date-picker.tsx";

const meta = {
  title: "Components/Forms/DatePicker",
  component: DatePicker,
  parameters: { spec },
  args: {
    label: "Due date",
    description: "Type it as MM/DD/YYYY or pick it.",
    defaultMonth: "2026-10",
    today: "2026-10-09",
    locale: "en-US",
  },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "20rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = {
  args: { defaultValue: "2026-10-14", defaultOpen: true },
  decorators: [
    (Story) => (
      <div style={{ paddingBlockEnd: "22rem" }}>
        <Story />
      </div>
    ),
  ],
};

export const BirthDate: Story = {
  args: {
    label: "Date of birth",
    defaultValue: "1990-05-17",
    defaultMonth: "1990-05",
    min: "1920-01-01",
    max: "2026-10-09",
    monthMenus: true,
    clearable: true,
    defaultOpen: true,
  },
  decorators: [
    (Story) => (
      <div style={{ paddingBlockEnd: "22rem" }}>
        <Story />
      </div>
    ),
  ],
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <DatePicker key={size} {...args} size={size} label={size} />
      ))}
    </div>
  ),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose a due date." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "2026-10-14" } };
