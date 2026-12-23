import "@culmen/css/link-preview.css";
import "@culmen/css/message.css";
import spec from "@culmen/core/specs/link-preview";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Message } from "../message/message.tsx";
import { LinkPreview } from "./link-preview.tsx";

const chart =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 72 72'%3E%3Crect width='72' height='72' fill='%23224'/%3E%3Cpath d='M10 58h52M18 58V44m12 14V34m12 24V22m12 36V12' stroke='%238cf' stroke-width='6'/%3E%3C/svg%3E";

const meta = {
  title: "Components/Data display/LinkPreview",
  component: LinkPreview,
  parameters: { spec, layout: "padded" },
  args: {
    href: "https://example.com/guide",
    title: "Retry uploads safely",
    description: "When to try again, how long to wait and when to stop.",
  },
} satisfies Meta<typeof LinkPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const InAMessage: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "0.5rem" }}>
      <Message author="Maya Chen">This explains the backoff better than I can.</Message>
      <LinkPreview
        {...args}
        site="Example guides"
        title="Waiting longer between tries, and why every client should add some chance to it"
        image={chart}
        onRemove={fn()}
      />
    </div>
  ),
};
