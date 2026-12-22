import "@culmen/css/avatar.css";
import spec from "@culmen/core/specs/avatar";
import type { AvatarPresence } from "./avatar.tsx";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Avatar } from "./avatar.tsx";

const meta = {
  title: "Components/Data display/Avatar",
  component: Avatar,
  parameters: { spec },
  args: { name: "Ada Lovelace" },
} satisfies Meta<typeof Avatar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Initials: Story = {};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "0.75rem", "align-items": "center" }}>
      <For each={spec.props.size.type}>
        {(size) => (
          <Avatar.Root size={size} role="img" aria-label="Ada Lovelace">
            <Avatar.Fallback>AL</Avatar.Fallback>
          </Avatar.Root>
        )}
      </For>
    </div>
  ),
};

const presences: AvatarPresence[] = ["online", "away", "busy", "offline"];

export const Presence: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      <For each={spec.props.size.type}>
        {(size) => (
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <For each={presences}>
              {(presence) => <Avatar name="Ada Lovelace" size={size} presence={presence} />}
            </For>
          </div>
        )}
      </For>
    </div>
  ),
};
