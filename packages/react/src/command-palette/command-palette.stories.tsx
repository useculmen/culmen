import "@culmen/css/command-palette.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import { createOperator, defineAction, type Operator } from "@culmen/core/engines/bridge";
import spec from "@culmen/core/specs/command-palette";
import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { CommandPalette } from "./command-palette.tsx";
import type { CommandPaletteProps } from "./types.ts";

const meta = {
  title: "Components/Navigation/CommandPalette",
  component: CommandPalette,
  parameters: { spec },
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

export const ServerSearch: Story = {
  args: {
    inline: true,
    defaultOpen: true,
    defaultQuery: "pro",
    search: (query) =>
      Promise.resolve([
        {
          type: "group",
          label: "Projects",
          items: ["Apollo", "Artemis"].map((name) => ({
            value: name,
            label: `${name}, matches ${query}`,
          })),
        },
      ]),
  },
};

export const Open: Story = { args: { inline: true, defaultOpen: true } };

function WordsToActionsPalette(props: CommandPaletteProps) {
  const [theme, setTheme] = useState("Light");
  const [size, setSize] = useState(14);
  const operator = useRef<Operator>(undefined);
  const shown = useRef({ theme, size });
  useEffect(() => {
    shown.current = { theme, size };
  }, [theme, size]);
  useEffect(() => {
    const created = createOperator();
    created.offer({
      setTheme: defineAction(
        {
          summary: "Change the theme",
          inputs: {
            theme: {
              type: "option",
              options: ["Light", "Dark"],
              required: true,
              holds: "The theme",
            },
          },
          effect: "change",
        },
        (inputs, { change }) =>
          change(
            { key: "theme", label: "Theme", read: () => shown.current.theme, write: setTheme },
            inputs.theme,
          ),
      ),
      setTextSize: defineAction(
        {
          summary: "Change the text size",
          inputs: { size: { type: "number", required: true, holds: "The size in pixels" } },
          effect: "change",
        },
        (inputs, { change }) =>
          change(
            { key: "size", label: "Text size", read: () => shown.current.size, write: setSize },
            inputs.size,
          ),
      ),
    });
    operator.current = created;
    return () => created.destroy();
  }, []);
  return (
    <Stack gap="4">
      <Text>
        {theme} theme, {size} pixels
      </Text>
      <CommandPalette
        {...props}
        model={{
          tools: () =>
            operator.current?.agent({ id: "assistant", name: "Assistant" }).tools() ?? [],
          choose: () =>
            Promise.resolve([
              { name: "setTheme", input: { theme: "Dark" } },
              { name: "setTextSize", input: { size: 18 } },
            ]),
        }}
      />
    </Stack>
  );
}

export const WordsToActions: Story = {
  args: { inline: true, defaultOpen: true, defaultQuery: "make it dark and big" },
  render: (args) => <WordsToActionsPalette {...args} />,
};
