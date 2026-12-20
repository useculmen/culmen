import "@culmen/css/tabs.css";
import spec from "@culmen/core/specs/tabs";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Tabs } from "./tabs.tsx";

const meta = {
  title: "Components/Navigation/Tabs",
  component: Tabs.Root,
  parameters: { spec },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <Tabs.Root {...args}>
        <Tabs.List aria-label="Snippet">
          <Tabs.Tab value="preview">Preview</Tabs.Tab>
          <Tabs.Tab value="code">Code</Tabs.Tab>
          <Tabs.Tab value="tests" disabled>
            Tests
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="preview">The rendered component, in light and dark mode.</Tabs.Panel>
        <Tabs.Panel value="code">The source that renders it.</Tabs.Panel>
        <Tabs.Panel value="tests">The conformance suite it passes.</Tabs.Panel>
      </Tabs.Root>
    </div>
  ),
} satisfies Meta<typeof Tabs.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const HorizontalTabs: Story = {};

export const VerticalTabs: Story = { args: { orientation: "vertical" } };

export const SecondTabSelected: Story = { args: { defaultValue: "code" } };
