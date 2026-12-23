import "@culmen/css/field.css";
import "@culmen/css/text-field.css";
import "@culmen/css/tour.css";
import spec from "@culmen/core/specs/tour";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { Tour, type TourProps } from "./tour.tsx";

const steps = [
  {
    target: "#tour-search",
    title: "Find any issue",
    description: "Search by title, number or the person it is assigned to.",
  },
  {
    target: "#tour-create",
    title: "Report a problem",
    description: "Write down what went wrong. You can add details later.",
  },
  { title: "You are ready", description: "Take the tour again from the help menu at any time." },
];

const screenshot = { width: 520, height: 384 };

const Screen = (props: TourProps) => {
  const [open, setOpen] = createSignal(() => props.defaultOpen ?? false);
  return (
    <div
      style={{
        display: "grid",
        "align-content": "start",
        gap: "1rem",
        "inline-size": "min(28rem, 90vi)",
        "min-block-size": props.defaultOpen ? "22rem" : undefined,
      }}
    >
      <div id="tour-search">
        <TextField label="Search issues" />
      </div>
      <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.5rem" }}>
        <Button id="tour-create">New issue</Button>
        <Button variant="outline" onClick={() => setOpen(true)}>
          Take the tour
        </Button>
      </div>
      <Tour {...props} open={open()} onOpenChange={setOpen} />
    </div>
  );
};

const meta = {
  title: "Components/Overlays/Tour",
  component: Tour,
  parameters: { spec },
  args: { steps },
  render: (args: TourProps) => <Screen {...args} />,
} satisfies Meta<typeof Tour>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = {
  args: { defaultOpen: true },
  parameters: { screenshot },
};

export const LastStep: Story = {
  args: { defaultOpen: true, defaultStep: 2 },
  parameters: { screenshot },
};
