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
  component: Item.Root,
  parameters: { spec },
} satisfies Meta<typeof Item.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Member: Story = {
  render: (args) => (
    <Item.Root {...args} style={{ "inline-size": "22rem" }}>
      <Item.Media>
        <Avatar.Root>
          <Avatar.Fallback>AR</Avatar.Fallback>
        </Avatar.Root>
      </Item.Media>
      <Item.Content>
        <Item.Title>Ada Reyes</Item.Title>
        <Item.Description>ada@example.com</Item.Description>
      </Item.Content>
      <Item.Actions>
        <Badge>Owner</Badge>
      </Item.Actions>
    </Item.Root>
  ),
};

export const Outline: Story = {
  args: { variant: "outline" },
  render: (args) => (
    <Item.Root {...args} style={{ "inline-size": "22rem" }}>
      <Item.Content>
        <Item.Title>Two-factor sign-in for every account in the workspace</Item.Title>
        <Item.Description>Required since March.</Item.Description>
      </Item.Content>
      <Item.Actions>
        <Button variant="outline" size="sm">
          Manage
        </Button>
      </Item.Actions>
    </Item.Root>
  ),
};
