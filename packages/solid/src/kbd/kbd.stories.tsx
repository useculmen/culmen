import "@culmen/css/kbd.css";
import spec from "@culmen/core/specs/kbd";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Kbd } from "./kbd.tsx";

const meta = {
  title: "Components/Data display/Kbd",
  component: Kbd,
  parameters: { spec },
} satisfies Meta<typeof Kbd>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Shortcut: Story = {
  render: () => (
    <p
      style={{
        margin: "0",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
      }}
    >
      Press <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> to search.
    </p>
  ),
};
