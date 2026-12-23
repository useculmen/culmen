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
