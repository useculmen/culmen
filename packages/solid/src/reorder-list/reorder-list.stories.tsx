import "@culmen/css/reorder-list.css";
import "@culmen/css/text-field.css";
import spec from "@culmen/core/specs/reorder-list";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { TextField } from "../text-field/text-field.tsx";
import { ReorderList } from "./reorder-list.tsx";

const meta = {
  title: "Components/Data display/ReorderList",
  component: ReorderList,
  parameters: { spec },
  args: {
    "aria-label": "Launch steps",
    defaultItems: [
      { id: "terms", label: "Check the terms" },
      { id: "photos", label: "Choose photos for the launch page" },
      { id: "prices", label: "Agree on prices" },
      { id: "email", label: "Write the welcome email" },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ "inline-size": "min(24rem, 100vi - 2rem)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ReorderList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Fields: Story = {
  args: {
    "aria-label": "Questions",
    defaultItems: [
      { id: "goal", label: "What do you want to do?" },
      { id: "team", label: "How large is your team?" },
      { id: "source", label: "How did you hear about us?" },
    ],
    children: (item) => <TextField label="Question" defaultValue={item.label} />,
  },
};
