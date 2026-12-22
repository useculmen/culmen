import "@culmen/css/button.css";
import "@culmen/css/alert-dialog.css";
import spec from "@culmen/core/specs/alert-dialog";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AlertDialog } from "./alert-dialog.tsx";

const meta = {
  title: "Components/Overlays/AlertDialog",
  component: AlertDialog.Content,
  parameters: { spec },
  render: () => (
    <AlertDialog.Root>
      <AlertDialog.Trigger variant="outline">Delete project</AlertDialog.Trigger>
      <AlertDialog.Content>
        <AlertDialog.Title>Delete this project?</AlertDialog.Title>
        <AlertDialog.Description>
          Its files and history are removed for everyone. This cannot be undone.
        </AlertDialog.Description>
        <AlertDialog.Actions>
          <AlertDialog.Close variant="outline">Cancel</AlertDialog.Close>
          <AlertDialog.Close danger>Delete project</AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>
  ),
} satisfies Meta<typeof AlertDialog.Content>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = {
  render: () => (
    <AlertDialog.Root defaultOpen>
      <AlertDialog.Content inline initialFocus="none">
        <AlertDialog.Title>Delete this project?</AlertDialog.Title>
        <AlertDialog.Description>
          Its files and history are removed for everyone. This cannot be undone.
        </AlertDialog.Description>
        <AlertDialog.Actions>
          <AlertDialog.Close variant="outline">Cancel</AlertDialog.Close>
          <AlertDialog.Close danger>Delete project</AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>
  ),
};
