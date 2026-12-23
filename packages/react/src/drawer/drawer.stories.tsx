import "@culmen/css/button.css";
import "@culmen/css/drawer.css";
import spec from "@culmen/core/specs/drawer";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Drawer } from "./index.ts";
import type { DrawerRootProps } from "./types.ts";

const Body = () => (
  <>
    <Drawer.Title>Filters</Drawer.Title>
    <Drawer.Description>Narrow the list of projects by owner and status.</Drawer.Description>
    <Drawer.Close variant="outline">Done</Drawer.Close>
  </>
);

const meta = {
  title: "Components/Overlays/Drawer",
  component: Drawer.Root,
  parameters: { spec },
  args: { side: "right" },
  render: (args: DrawerRootProps) => (
    <Drawer.Root {...args}>
      <Drawer.Trigger variant="outline">Filters</Drawer.Trigger>
      <Drawer.Content>
        <Body />
      </Drawer.Content>
    </Drawer.Root>
  ),
} satisfies Meta<typeof Drawer.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Heights: Story = {
  args: { defaultOpen: true, side: "bottom", snapPoints: [0.5, 0.9] },
  parameters: { screenshot: { width: 416, height: 640 } },
  render: (args: DrawerRootProps) => (
    <div style={{ blockSize: "36rem", inlineSize: "min(24rem, 90vi)" }}>
      <Drawer.Root {...args}>
        <Drawer.Trigger variant="outline">Filters</Drawer.Trigger>
        <Drawer.Content style={{ blockSize: "90%" }}>
          <Drawer.Handle />
          <Body />
        </Drawer.Content>
      </Drawer.Root>
    </div>
  ),
};
