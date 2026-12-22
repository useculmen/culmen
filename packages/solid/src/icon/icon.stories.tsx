import "@culmen/css/icon.css";
import spec from "@culmen/core/specs/icon";
import { iconNames } from "@culmen/icons";
import iconSprite from "@culmen/icons/sprite.svg?url";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Icon, IconProvider } from "./icon.tsx";

const meta: Meta<typeof Icon> = {
  title: "Foundations/Icon",
  component: Icon,
  parameters: { spec },
  args: { name: "search", label: "Search" },
  decorators: [(Story) => <IconProvider sprite={iconSprite}>{Story()}</IconProvider>],
};

export default meta;

type Story = StoryObj<typeof Icon>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem", "align-items": "center" }}>
      <For each={spec.props.size.type}>
        {(size) => (
          <span>
            <Icon name="sparkles" size={size} decorative /> {size}
          </span>
        )}
      </For>
    </div>
  ),
};

export const AllIcons: Story = {
  parameters: { screenshot: { width: 1024, height: 1400 } },
  render: () => (
    <ul
      style={{
        display: "grid",
        "inline-size": "60rem",
        "max-inline-size": "100%",
        "grid-template-columns": "repeat(auto-fill, minmax(9rem, 1fr))",
        gap: "0.75rem",
        padding: 0,
        "list-style": "none",
        "font-size": "0.875rem",
      }}
    >
      <For each={iconNames}>
        {(name) => (
          <li style={{ display: "flex", gap: "0.5rem", "align-items": "center" }}>
            <Icon name={name} decorative />
            {name}
          </li>
        )}
      </For>
    </ul>
  ),
};
