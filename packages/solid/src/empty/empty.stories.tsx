import "@culmen/css/button.css";
import "@culmen/css/empty.css";
import spec from "@culmen/core/specs/empty";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Empty } from "./empty.tsx";

const meta = {
  title: "Components/Feedback/Empty",
  component: Empty.Root,
  parameters: { spec },
} satisfies Meta<typeof Empty.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

const Folder = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M3 7h18M3 7v12h18V7M3 7l2-4h14l2 4" />
  </svg>
);

export const Default: Story = {
  render: (args) => (
    <Empty.Root {...args} style={{ "inline-size": "22rem" }}>
      <Empty.Media>
        <Folder />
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
      <Empty.Title>No results</Empty.Title>
      <Empty.Description>Nothing matches “quarterly”. Try a shorter search.</Empty.Description>
      <Empty.Actions>
        <Button variant="ghost">Clear search</Button>
      </Empty.Actions>
    </Empty.Root>
  ),
};
