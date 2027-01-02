import "@culmen/css/request-form.css";
import spec from "@culmen/core/specs/request-form";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { RequestForm } from "./request-form.tsx";

const meta = {
  title: "Components/Agents/RequestForm",
  component: RequestForm,
  parameters: { spec },
  args: {
    title: "Where should I deploy the preview?",
    description: "I need these before I can start the deploy.",
    fields: [
      { name: "name", label: "Name", type: "text", required: true, value: "checkout-preview" },
      {
        name: "region",
        label: "Region",
        type: "choice",
        required: true,
        options: [
          { value: "eu", label: "Europe", description: "Closest to your team" },
          { value: "us", label: "United States" },
        ],
      },
      { name: "copies", label: "Copies", type: "integer", min: 1, max: 5, value: 2 },
      { name: "seed", label: "Fill it with sample data", type: "boolean", value: true },
    ],
    onAnswer: fn(),
    onSkip: fn(),
  },
  render: (args) => (
    <div style={{ "inline-size": "24rem", "max-inline-size": "100%" }}>
      <RequestForm {...args} />
    </div>
  ),
} satisfies Meta<typeof RequestForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const EveryKindOfField: Story = {
  parameters: { ready: ".culmen-date-picker" },
  args: {
    title: "Set up the customer call",
    description: undefined,
    fields: [
      { name: "topic", label: "Topic", type: "text", required: true },
      { name: "guest", label: "Guest", type: "email", description: "They get the invitation." },
      { name: "link", label: "Link to the ticket", type: "url" },
      {
        name: "start",
        label: "Start of the call",
        type: "date-time",
        value: "2027-01-14T09:30:15Z",
      },
      { name: "due", label: "Send the summary by", type: "date", value: "2027-01-15" },
      { name: "length", label: "Length in hours", type: "number", min: 0.25, max: 4, value: 0.5 },
      {
        name: "zone",
        label: "Time zone",
        type: "choice",
        options: ["Berlin", "Kolkata", "Lagos", "London", "New York", "Tokyo", "Sydney"].map(
          (label) => ({ value: label, label }),
        ),
      },
      {
        name: "prepare",
        label: "What should I prepare?",
        type: "choices",
        options: [
          { value: "history", label: "Order history" },
          { value: "tickets", label: "Open tickets" },
          { value: "notes", label: "Notes from the last call" },
        ],
        value: ["history"],
      },
      { name: "record", label: "Record the call", type: "boolean" },
    ],
  },
};

export const Answered: Story = {
  args: { disabled: true },
};
