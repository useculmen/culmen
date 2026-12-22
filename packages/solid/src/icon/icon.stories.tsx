import "@culmen/css/icon.css";
import spec from "@culmen/core/specs/icon";
import { approvalIcon, iconNames } from "@culmen/icons";
import { approvalIcon as approvalSolidIcon } from "@culmen/icons/solid";
import solidSprite from "@culmen/icons/solid.svg?url";
import iconSprite from "@culmen/icons/sprite.svg?url";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Icon, IconProvider } from "./icon.tsx";

const meta: Meta<typeof Icon> = {
  title: "Foundations/Icon",
  component: Icon,
  parameters: { spec },
  args: { icon: "search", label: "Search" },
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
            <Icon icon="generate" size={size} decorative /> {size}
          </span>
        )}
      </For>
    </div>
  ),
};

export const TwoTone: Story = {
  render: () => (
    <div style={{ display: "flex", "flex-wrap": "wrap", gap: "1rem", "font-size": "2rem" }}>
      <For each={[false, true]}>
        {(twoTone) => (
          <For each={["approval", "agent", "delete", "chart", "send"] as const}>
            {(icon) => <Icon icon={icon} twoTone={twoTone} decorative />}
          </For>
        )}
      </For>
    </div>
  ),
};

export const PlaysOnHover: Story = {
  args: { icon: "delete", label: "Delete", twoTone: true, animated: true },
};

export const Imported: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem", "font-size": "2rem" }}>
      <Icon icon={approvalIcon} decorative />
      <Icon icon={approvalSolidIcon} twoTone decorative />
    </div>
  ),
};

export const AllIcons: Story = {
  parameters: { screenshot: { width: 1024, height: 1900 } },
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
        "font-family": "var(--culmen-font-family-text)",
        "font-size": "0.875rem",
      }}
    >
      <For each={iconNames}>
        {(name) => (
          <li style={{ display: "flex", gap: "0.5rem", "align-items": "center" }}>
            <Icon icon={name} decorative />
            {name}
          </li>
        )}
      </For>
    </ul>
  ),
};

export const AllSolidIcons: Story = {
  ...AllIcons,
  decorators: [(Story) => <IconProvider sprite={solidSprite}>{Story()}</IconProvider>],
};
