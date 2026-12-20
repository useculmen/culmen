import "@culmen/css/accordion.css";
import spec from "@culmen/core/specs/accordion";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Accordion } from "./accordion.tsx";

const faq = [
  ["shipping", "When will my order ship?", "Orders ship within two business days."],
  ["returns", "Can I return an item?", "Yes, within 30 days of delivery."],
  ["gifts", "Do you wrap gifts?", "Add gift wrap at checkout."],
] as const;

const meta = {
  title: "Components/Data display/Accordion",
  component: Accordion.Root,
  parameters: { spec },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <Accordion.Root {...args}>
        <For each={faq}>
          {([value, trigger, panel]) => (
            <Accordion.Item value={value}>
              <Accordion.Header>
                <Accordion.Trigger>{trigger}</Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Panel>{panel}</Accordion.Panel>
            </Accordion.Item>
          )}
        </For>
      </Accordion.Root>
    </div>
  ),
} satisfies Meta<typeof Accordion.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const FirstOpen: Story = { args: { defaultValue: ["shipping"] } };

export const Multiple: Story = { args: { multiple: true, defaultValue: ["shipping", "gifts"] } };
