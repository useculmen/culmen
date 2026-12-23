import "@culmen/css/hover-card.css";
import spec from "@culmen/core/specs/hover-card";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { HoverCard } from "./index.ts";
import type { HoverCardContentProps } from "./types.ts";

const Profile = () => (
  <>
    <strong>Ada Lovelace</strong>
    <span style={{ color: "var(--culmen-color-fg-muted)" }}>
      Maintainer of the analytical engine docs. Joined in 1843.
    </span>
  </>
);

const link = {
  color: "var(--culmen-color-fg-default)",
  fontFamily: "var(--culmen-font-family-text)",
};

const meta = {
  title: "Components/Overlays/HoverCard",
  component: HoverCard.Content,
  parameters: { spec },
  args: { side: "bottom", align: "center" },
  render: (args: HoverCardContentProps) => (
    <HoverCard.Root>
      <HoverCard.Trigger href="#ada" style={link}>
        @ada
      </HoverCard.Trigger>
      <HoverCard.Content {...args}>
        <Profile />
      </HoverCard.Content>
    </HoverCard.Root>
  ),
} satisfies Meta<typeof HoverCard.Content>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = {
  render: (args) => (
    <div style={{ minBlockSize: "8rem", minInlineSize: "18rem" }}>
      <HoverCard.Root defaultOpen>
        <HoverCard.Trigger href="#ada" style={link}>
          @ada
        </HoverCard.Trigger>
        <HoverCard.Content {...args} align="start">
          <Profile />
        </HoverCard.Content>
      </HoverCard.Root>
    </div>
  ),
};
