import "@culmen/css/menu.css";
import "@culmen/css/menubar.css";
import spec from "@culmen/core/specs/menubar";
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Menubar, type MenubarRootProps } from "./menubar.tsx";

const Frame = (props: { args: MenubarRootProps; children: JSX.Element }) => (
  <div style={{ "inline-size": "22rem", "block-size": "15rem" }}>
    <Menubar.Root aria-label="Editor" {...props.args}>
      {props.children}
    </Menubar.Root>
  </div>
);

const meta = {
  title: "Components/Navigation/Menubar",
  component: Menubar.Root,
  parameters: { spec },
  render: (args) => (
    <Frame args={args}>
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
    </Frame>
  ),
} satisfies Meta<typeof Menubar.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EditOpen: Story = {};

export const Closed: Story = {
  render: (args) => (
    <Frame args={args}>
      <Menubar.Menu>
        <Menubar.Trigger>File</Menubar.Trigger>
        <Menubar.Content>
          <Menubar.Item>New file</Menubar.Item>
        </Menubar.Content>
      </Menubar.Menu>
      <Menubar.Menu>
        <Menubar.Trigger>Edit</Menubar.Trigger>
        <Menubar.Content>
          <Menubar.Item>Undo</Menubar.Item>
        </Menubar.Content>
      </Menubar.Menu>
      <Menubar.Menu>
        <Menubar.Trigger>View</Menubar.Trigger>
        <Menubar.Content>
          <Menubar.Item>Zoom in</Menubar.Item>
        </Menubar.Content>
      </Menubar.Menu>
    </Frame>
  ),
};

export const ViewOptions: Story = {
  render: (args) => (
    <Frame args={args}>
      <Menubar.Menu>
        <Menubar.Trigger>Edit</Menubar.Trigger>
        <Menubar.Content>
          <Menubar.Item>Undo</Menubar.Item>
        </Menubar.Content>
      </Menubar.Menu>
      <Menubar.Menu defaultOpen>
        <Menubar.Trigger>View</Menubar.Trigger>
        <Menubar.Content>
          <Menubar.CheckboxItem value="sidebar" defaultChecked>
            Show sidebar
          </Menubar.CheckboxItem>
          <Menubar.CheckboxItem value="minimap">Show minimap</Menubar.CheckboxItem>
          <Menubar.Separator />
          <Menubar.RadioGroup defaultValue="comfortable">
            <Menubar.GroupLabel>Density</Menubar.GroupLabel>
            <Menubar.RadioItem value="compact">Compact</Menubar.RadioItem>
            <Menubar.RadioItem value="comfortable">Comfortable</Menubar.RadioItem>
          </Menubar.RadioGroup>
        </Menubar.Content>
      </Menubar.Menu>
    </Frame>
  ),
};

export const WithSubmenu: Story = {
  render: (args) => (
    <div style={{ "inline-size": "22rem", "block-size": "15rem" }}>
      <Menubar.Root aria-label="Editor" {...args}>
        <Menubar.Menu defaultOpen>
          <Menubar.Trigger>File</Menubar.Trigger>
          <Menubar.Content>
            <Menubar.Item>New file</Menubar.Item>
            <Menubar.Sub defaultOpen>
              <Menubar.SubTrigger>Open recent</Menubar.SubTrigger>
              <Menubar.SubContent>
                <Menubar.Item>upload.ts</Menubar.Item>
                <Menubar.Item>retry.ts</Menubar.Item>
              </Menubar.SubContent>
            </Menubar.Sub>
            <Menubar.Separator />
            <Menubar.Item disabled>Save</Menubar.Item>
          </Menubar.Content>
        </Menubar.Menu>
        <Menubar.Menu>
          <Menubar.Trigger>Edit</Menubar.Trigger>
          <Menubar.Content>
            <Menubar.Item>Undo</Menubar.Item>
          </Menubar.Content>
        </Menubar.Menu>
      </Menubar.Root>
    </div>
  ),
};
