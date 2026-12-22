import "@culmen/css/avatar.css";
import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/item.css";
import spec from "@culmen/core/specs/item";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Avatar } from "../avatar/avatar.tsx";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { Item } from "./item.tsx";

const meta = {
  title: "Components/Data display/Item",
  component: Item,
  parameters: { spec },
  args: { title: "Ada Reyes" },
} satisfies Meta<typeof Item>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Member: Story = {
  render: (args) => (
    <Item
      {...args}
      style={{ "inline-size": "22rem" }}
      media={
        <Avatar.Root>
          <Avatar.Fallback>AR</Avatar.Fallback>
        </Avatar.Root>
      }
      title="Ada Reyes"
      description="ada@example.com"
      actions={<Badge>Owner</Badge>}
    />
  ),
};

export const Outline: Story = {
  args: { variant: "outline" },
  render: (args) => (
    <Item
      {...args}
      style={{ "inline-size": "22rem" }}
      title="Two-factor sign-in for every account in the workspace"
      description="Required since March."
      actions={
        <Button variant="outline" size="sm">
          Manage
        </Button>
      }
    />
  ),
};
