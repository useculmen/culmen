import "@culmen/css/button.css";
import "@culmen/css/empty.css";
import "@culmen/css/icon.css";
import spec from "@culmen/core/specs/empty";
import inbox from "@culmen/icons/3d/inbox.webp";
import iconSprite from "@culmen/icons/sprite.svg?url";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Icon, IconProvider } from "../icon/icon.tsx";
import { Empty } from "./empty.tsx";

const meta = {
  title: "Components/Feedback/Empty",
  component: Empty,
  parameters: { spec },
  args: { title: "No projects yet" },
  decorators: [(Story) => <IconProvider sprite={iconSprite}>{Story()}</IconProvider>],
} satisfies Meta<typeof Empty>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <Empty
      {...args}
      style={{ "inline-size": "22rem" }}
      media={<Icon icon="folder" decorative />}
      title="No projects yet"
      description="Create a project to start tracking work."
      actions={
        <>
          <Button>Create project</Button>
          <Button variant="outline">Import</Button>
        </>
      }
    />
  ),
};

export const NoResults: Story = {
  render: (args) => (
    <Empty
      {...args}
      style={{ "inline-size": "22rem" }}
      media={<Icon icon="search" decorative />}
      title="No results"
      description="Nothing matches “quarterly”. Try a shorter search."
      actions={<Button variant="ghost">Clear search</Button>}
    />
  ),
};

export const With3DPicture: Story = {
  name: "With 3D Picture",
  render: (args) => (
    <Empty
      {...args}
      style={{ "inline-size": "22rem" }}
      media={<img src={inbox} alt="" />}
      title="You are all caught up"
      description="New messages arrive here."
    />
  ),
};
