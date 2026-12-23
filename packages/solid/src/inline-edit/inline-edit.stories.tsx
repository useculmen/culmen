import "@culmen/css/heading.css";
import "@culmen/css/inline-edit.css";
import "@culmen/css/menu.css";
import "@culmen/css/button.css";
import spec from "@culmen/core/specs/inline-edit";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Heading } from "../heading/heading.tsx";
import { Menu } from "../menu/menu.tsx";
import { InlineEdit } from "./inline-edit.tsx";

const meta = {
  title: "Components/Forms/InlineEdit",
  component: InlineEdit,
  parameters: { spec },
  args: { label: "project name", defaultValue: "Apollo launch plan", required: true },
  decorators: [
    (Story) => (
      <div
        style={{
          "inline-size": "20rem",
          font: "var(--culmen-font-size-300) var(--culmen-font-family-text)",
        }}
      >
        {Story()}
      </div>
    ),
  ],
} satisfies Meta<typeof InlineEdit>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Editing: Story = { args: { defaultEditing: true } };

export const InAHeading: Story = {
  render: (args) => (
    <Heading level={2} size="lg">
      <InlineEdit {...args} />
    </Heading>
  ),
};

export const Empty: Story = {
  args: {
    label: "description",
    defaultValue: "",
    required: false,
    placeholder: "Add a description",
  },
};

const taken = ["Roadmap", "Budget"];

export const Validated: Story = {
  args: {
    label: "file name",
    defaultValue: "Notes",
    validate: (name) =>
      taken.includes(name) ? `There is already a file named ${name}.` : undefined,
  },
};

export const RenameFromAMenu: Story = {
  render: () => {
    const [editing, setEditing] = createSignal(false);
    return (
      <div style={{ display: "flex", gap: "0.5rem", "align-items": "start" }}>
        <InlineEdit
          label="folder name"
          defaultValue="Research"
          editing={editing()}
          onEditingChange={setEditing}
        />
        <Menu.Root>
          <Menu.Trigger variant="outline">More</Menu.Trigger>
          <Menu.Content>
            <Menu.Item onSelect={() => setEditing(true)}>Rename</Menu.Item>
          </Menu.Content>
        </Menu.Root>
      </div>
    );
  },
};

export const Disabled: Story = { args: { disabled: true } };
