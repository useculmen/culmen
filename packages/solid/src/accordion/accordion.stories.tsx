import "@culmen/css/accordion.css";
import spec from "@culmen/core/specs/accordion";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Accordion } from "./accordion.tsx";

const faq = [
  {
    value: "shipping",
    label: "When will my order ship?",
    content: "Orders ship within two business days.",
  },
  { value: "returns", label: "Can I return an item?", content: "Yes, within 30 days of delivery." },
  { value: "gifts", label: "Do you wrap gifts?", content: "Add gift wrap at checkout." },
] as const;

const meta = {
  title: "Components/Data display/Accordion",
  component: Accordion,
  parameters: { spec },
  args: { items: faq },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <Accordion {...args} />
    </div>
  ),
} satisfies Meta<typeof Accordion>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const FirstOpen: Story = { args: { defaultValue: ["shipping"] } };

export const Multiple: Story = { args: { multiple: true, defaultValue: ["shipping", "gifts"] } };
