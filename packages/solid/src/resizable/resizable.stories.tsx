import "@culmen/css/resizable.css";
import spec from "@culmen/core/specs/resizable";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Resizable } from "./resizable.tsx";

const pane = { padding: "0.75rem", "font-family": "var(--culmen-font-family-text)" };

const meta = {
  title: "Components/Layout/Resizable",
  component: Resizable.Root,
  parameters: { spec },
  render: (args) => (
    <div
      style={{
        "inline-size": "22rem",
        "block-size": "12rem",
        border: "1px solid var(--culmen-color-border-default)",
        "border-radius": "var(--culmen-radius-control)",
      }}
    >
      <Resizable.Root {...args}>
        <Resizable.Panel defaultSize={35} minSize={20} collapsible>
          <div style={pane}>Files</div>
        </Resizable.Panel>
        <Resizable.Handle aria-label="Resize files" />
        <Resizable.Panel>
          <div style={pane}>Editor</div>
        </Resizable.Panel>
      </Resizable.Root>
    </div>
  ),
} satisfies Meta<typeof Resizable.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};

export const Vertical: Story = { args: { orientation: "vertical" } };

export const Nested: Story = {
  render: () => (
    <div
      style={{
        "inline-size": "22rem",
        "block-size": "12rem",
        border: "1px solid var(--culmen-color-border-default)",
        "border-radius": "var(--culmen-radius-control)",
      }}
    >
      <Resizable.Root>
        <Resizable.Panel defaultSize={35}>
          <div style={pane}>Files</div>
        </Resizable.Panel>
        <Resizable.Handle aria-label="Resize files" />
        <Resizable.Panel>
          <Resizable.Root orientation="vertical">
            <Resizable.Panel defaultSize={65}>
              <div style={pane}>Editor</div>
            </Resizable.Panel>
            <Resizable.Handle aria-label="Resize terminal" />
            <Resizable.Panel>
              <div style={pane}>Terminal</div>
            </Resizable.Panel>
          </Resizable.Root>
        </Resizable.Panel>
      </Resizable.Root>
    </div>
  ),
};
