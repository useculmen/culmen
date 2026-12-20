import "@culmen/css/stepper.css";
import spec from "@culmen/core/specs/stepper";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Stepper } from "./stepper.tsx";

const meta = {
  title: "Components/Navigation/Stepper",
  component: Stepper,
  parameters: { spec },
  decorators: [(Story) => <div style={{ "inline-size": "24rem" }}>{Story()}</div>],
  args: {
    steps: [{ label: "Cart" }, { label: "Delivery" }, { label: "Payment" }, { label: "Review" }],
    current: 1,
  },
} satisfies Meta<typeof Stepper>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Vertical: Story = { args: { orientation: "vertical", current: 2 } };

export const AllComplete: Story = { args: { current: 4 } };
