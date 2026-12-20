import "@culmen/css/error-summary.css";
import spec from "@culmen/core/specs/error-summary";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ErrorSummary } from "./error-summary.tsx";

const meta = {
  title: "Components/Forms/ErrorSummary",
  component: ErrorSummary,
  parameters: { spec },
  args: {
    autoFocus: false,
    errors: [
      { field: "email", message: "Enter an email address, like name@example.com" },
      { field: "start", message: "Enter a start time" },
      { message: "Your session ran out, so sign in again" },
    ],
  },
} satisfies Meta<typeof ErrorSummary>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const OneError: Story = {
  args: {
    title: "Fix one thing to continue",
    errors: [{ field: "card", message: "Enter the 16 digits on the front of your card" }],
  },
};
