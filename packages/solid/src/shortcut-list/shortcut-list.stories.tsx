import "@culmen/css/dialog.css";
import "@culmen/css/shortcut-list.css";
import spec from "@culmen/core/specs/shortcut-list";
import { useShortcut } from "@ui-sdk/solid/shortcuts";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Dialog } from "../dialog/dialog.tsx";
import { withIcons } from "../story-support/icons.tsx";
import { ShortcutList } from "./shortcut-list.tsx";

const meta = {
  title: "Components/Data display/ShortcutList",
  component: ShortcutList,
  decorators: [withIcons],
  parameters: { spec },
  args: {
    shortcuts: [
      { description: "Open the next issue", hint: "J" },
      { description: "Open the previous issue", hint: "K" },
      { description: "Search or run a command", hint: "Ctrl+K" },
    ],
  },
  render: (args) => (
    <div style={{ "inline-size": "20rem" }}>
      <ShortcutList {...args} />
    </div>
  ),
} satisfies Meta<typeof ShortcutList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const GivenShortcuts: Story = {};

function Help() {
  const [open, setOpen] = createSignal(false);
  useShortcut("?", () => setOpen(true), { description: "Show keyboard shortcuts" });
  useShortcut("/", () => {}, { description: "Search" });
  return (
    <Dialog.Root open={open()} onOpenChange={setOpen}>
      <Dialog.Trigger variant="outline">Keyboard shortcuts</Dialog.Trigger>
      <Dialog.Content size="sm">
        <Dialog.Title>Keyboard shortcuts</Dialog.Title>
        <Dialog.Description>Press ? on any screen to see this list.</Dialog.Description>
        <ShortcutList />
        <Dialog.Actions>
          <Dialog.Close>Done</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.Root>
  );
}

export const HelpDialog: Story = { render: () => <Help /> };
