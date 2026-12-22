import "@culmen/css/button.css";
import "@culmen/css/empty.css";
import "@culmen/css/icon.css";
import spec from "@culmen/core/specs/empty";
import iconSprite from "@culmen/icons/sprite.svg?url";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Icon, IconProvider } from "../icon/icon.tsx";
import { Empty } from "./empty.tsx";

const meta = {
  title: "Components/Feedback/Empty",
  component: Empty.Root,
  parameters: { spec },
  decorators: [(Story) => <IconProvider sprite={iconSprite}>{Story()}</IconProvider>],
} satisfies Meta<typeof Empty.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <Empty.Root {...args} style={{ "inline-size": "22rem" }}>
      <Empty.Media>
        <Icon name="folder" decorative />
      </Empty.Media>
      <Empty.Title>No projects yet</Empty.Title>
      <Empty.Description>Create a project to start tracking work.</Empty.Description>
      <Empty.Actions>
        <Button>Create project</Button>
        <Button variant="outline">Import</Button>
      </Empty.Actions>
    </Empty.Root>
  ),
};

export const NoResults: Story = {
  render: (args) => (
    <Empty.Root {...args} style={{ "inline-size": "22rem" }}>
      <Empty.Media>
        <Icon name="search" decorative />
      </Empty.Media>
      <Empty.Title>No results</Empty.Title>
      <Empty.Description>Nothing matches “quarterly”. Try a shorter search.</Empty.Description>
      <Empty.Actions>
        <Button variant="ghost">Clear search</Button>
      </Empty.Actions>
    </Empty.Root>
  ),
};
