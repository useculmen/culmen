import "@culmen/css/avatar.css";
import spec from "@culmen/core/specs/avatar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "./index.ts";
import type { AvatarPresence } from "./types.ts";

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
    <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
      {spec.props.size.type.map((size) => (
        <Avatar.Root key={size} size={size} role="img" aria-label="Ada Lovelace">
          <Avatar.Fallback>AL</Avatar.Fallback>
        </Avatar.Root>
      ))}
    </div>
  ),
};

const presences: AvatarPresence[] = ["online", "away", "busy", "offline"];

export const Presence: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      {spec.props.size.type.map((size) => (
        <div key={size} style={{ display: "flex", gap: "0.75rem" }}>
          {presences.map((presence) => (
            <Avatar key={presence} name="Ada Lovelace" size={size} presence={presence} />
          ))}
        </div>
      ))}
    </div>
  ),
};
