import "@culmen/css/stepper.css";
import spec from "@culmen/core/specs/stepper";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stepper, type StepperProps } from "./index.ts";

const meta = {
  title: "Components/Navigation/Stepper",
  component: Stepper,
  parameters: { spec },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "24rem" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    steps: [{ label: "Cart" }, { label: "Delivery" }, { label: "Payment" }, { label: "Review" }],
    current: 1,
  },
} satisfies Meta<typeof Stepper>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Vertical: Story = { args: { orientation: "vertical", current: 2 } };

const detailed = [
  { label: "Account", description: "Name and email" },
  { label: "Address", description: "The postcode is missing", invalid: true },
  { label: "Payment", description: "Card or bank transfer" },
  { label: "Review" },
];

const Pressable = (props: StepperProps) => {
  const [current, setCurrent] = useState(props.current);
  return <Stepper {...props} current={current} onCurrentChange={setCurrent} />;
};

export const GoBack: Story = {
  args: { steps: detailed, current: 2 },
  render: (args) => <Pressable {...args} />,
};

export const GoBackVertical: Story = {
  args: { steps: detailed, current: 2, orientation: "vertical" },
  render: (args) => <Pressable {...args} />,
};

export const AllComplete: Story = { args: { current: 4 } };
