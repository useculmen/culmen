import "@culmen/css/menu.css";
import "@culmen/css/menubar.css";
import spec from "@culmen/core/specs/menubar";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Menubar } from "./menubar.tsx";

const meta = {
  title: "Components/Navigation/Menubar",
  component: Menubar.Root,
  parameters: { spec },
  render: (args) => (
    <div style={{ "inline-size": "22rem", "block-size": "15rem" }}>
      <Menubar.Root aria-label="Editor" {...args}>
        <Menubar.Menu>
          <Menubar.Trigger>File</Menubar.Trigger>
          <Menubar.Content>
            <Menubar.Item>New file</Menubar.Item>
            <Menubar.Item>Open…</Menubar.Item>
            <Menubar.Separator />
            <Menubar.Item>Save</Menubar.Item>
          </Menubar.Content>
        </Menubar.Menu>
        <Menubar.Menu defaultOpen>
          <Menubar.Trigger>Edit</Menubar.Trigger>
          <Menubar.Content>
            <Menubar.Item>Undo</Menubar.Item>
            <Menubar.Item>Redo</Menubar.Item>
            <Menubar.Separator />
            <Menubar.Item>Find</Menubar.Item>
          </Menubar.Content>
        </Menubar.Menu>
        <Menubar.Menu>
          <Menubar.Trigger>View</Menubar.Trigger>
          <Menubar.Content>
            <Menubar.CheckboxItem value="sidebar" defaultChecked>
              Show sidebar
            </Menubar.CheckboxItem>
            <Menubar.CheckboxItem value="minimap">Show minimap</Menubar.CheckboxItem>
          </Menubar.Content>
        </Menubar.Menu>
      </Menubar.Root>
    </div>
  ),
} satisfies Meta<typeof Menubar.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EditOpen: Story = {};
