import "@culmen/css/toggle.css";
import spec from "@culmen/core/specs/toggle";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Toggle } from "./toggle.tsx";

const meta = {
  title: "Components/Actions/Toggle",
  component: Toggle,
  parameters: { spec },
  args: { children: "Bold" },
} satisfies Meta<typeof Toggle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "0.5rem", "align-items": "center" }}>
      <Toggle>Bold</Toggle>
      <Toggle defaultPressed>Italic</Toggle>
      <Toggle variant="outline">Underline</Toggle>
      <Toggle variant="outline" defaultPressed>
        Code
      </Toggle>
    </div>
  ),
};
