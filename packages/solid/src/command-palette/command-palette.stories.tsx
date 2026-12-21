import "@culmen/css/command-palette.css";
import spec from "@culmen/core/specs/command-palette";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withIcons } from "../story-support/icons.tsx";
import { CommandPalette } from "./command-palette.tsx";

const meta = {
  title: "Components/Navigation/CommandPalette",
  component: CommandPalette,
  parameters: { spec },
  decorators: [withIcons],
  args: {
    shortcut: "mod+k",
    items: [
      {
        type: "group",
        label: "Navigation",
        items: [
          { value: "home", label: "Go home", icon: "home", shortcut: "mod+h" },
          { value: "projects", label: "Open projects", icon: "folder", keywords: ["work"] },
          { value: "settings", label: "Open settings", icon: "settings", shortcut: "mod+," },
        ],
      },
      {
        type: "group",
        label: "Preferences",
        items: [
          {
            value: "theme",
            label: "Change theme",
            icon: "palette",
            items: [
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
              { value: "system", label: "Match the system" },
            ],
          },
          { value: "delete", label: "Delete project", icon: "delete", disabled: true },
        ],
      },
    ],
  },
} satisfies Meta<typeof CommandPalette>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <>
      <p style={{ margin: 0, color: "var(--culmen-color-fg-muted)" }}>Press Ctrl+K or ⌘K.</p>
      <CommandPalette {...args} />
    </>
  ),
};

export const Open: Story = { args: { inline: true, defaultOpen: true } };
