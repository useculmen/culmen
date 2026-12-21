import "@culmen/css/button.css";
import "@culmen/css/dialog.css";
import spec from "@culmen/core/specs/dialog";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withIcons } from "../story-support/icons.tsx";
import { Dialog, type DialogContentProps } from "./dialog.tsx";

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
