import "@culmen/css/button.css";
import "@culmen/css/dialog.css";
import spec from "@culmen/core/specs/dialog";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { withIcons } from "../story-support/icons.tsx";
import { Dialog } from "./index.ts";
import type { DialogContentProps } from "./types.ts";

const terms = [
  "You keep the rights to everything you upload.",
  "We store your files only to run the service for you.",
  "You can export your files at any time, in the format you uploaded them in.",
  "You can delete your account from the settings page.",
  "We delete your files within 30 days after you close your account.",
  "We tell you by email before a change to these terms takes effect.",
  "Do not upload files that you have no right to share.",
  "Write to support if you have a question about these terms.",
];

const meta = {
  title: "Components/Overlays/Dialog",
  component: Dialog.Content,
  decorators: [withIcons],
  parameters: { spec },
  args: { size: "md" },
  render: (args: DialogContentProps) => (
    <Dialog.Root>
      <Dialog.Trigger variant="outline">Share</Dialog.Trigger>
      <Dialog.Content {...args}>
        <Dialog.Title>Share link</Dialog.Title>
        <Dialog.Description>Anyone with the link can view this project.</Dialog.Description>
        <Dialog.Actions>
          <Dialog.Close variant="outline">Cancel</Dialog.Close>
          <Dialog.Close>Copy link</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.Root>
  ),
} satisfies Meta<typeof Dialog.Content>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = {
  render: (args) => (
    <Dialog.Root defaultOpen modal={false}>
      <Dialog.Content {...args} inline initialFocus="none">
        <Dialog.Title>Share link</Dialog.Title>
        <Dialog.Description>Anyone with the link can view this project.</Dialog.Description>
        <Dialog.Actions>
          <Dialog.Close variant="outline">Cancel</Dialog.Close>
          <Dialog.Close>Copy link</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.Root>
  ),
};

export const LongContent: Story = {
  render: (args) => (
    <div style={{ blockSize: "26rem" }}>
      <Dialog.Root defaultOpen modal={false}>
        <Dialog.Content {...args} inline initialFocus="none">
          <Dialog.Title>Terms of use</Dialog.Title>
          <Dialog.Description>Read the terms before you accept them.</Dialog.Description>
          {terms.map((term) => (
            <p key={term} style={{ margin: 0 }}>
              {term}
            </p>
          ))}
          <Dialog.Actions>
            <Dialog.Close variant="outline">Decline</Dialog.Close>
            <Dialog.Close>Accept</Dialog.Close>
          </Dialog.Actions>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  ),
};
