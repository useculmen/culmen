import "@culmen/css/branch.css";
import spec from "@culmen/core/specs/branch";
import iconSprite from "@culmen/icons/sprite.svg?url";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { IconProvider } from "../icon/icon.tsx";
import { Branch } from "./branch.tsx";

const meta = {
  title: "Agentic/Branch",
  component: Branch,
  parameters: { spec },
  args: { defaultValue: 2, total: 3 },
  decorators: [(Story) => <IconProvider sprite={iconSprite}>{Story()}</IconProvider>],
} satisfies Meta<typeof Branch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const First: Story = { args: { defaultValue: 1 } };

export const Last: Story = { args: { defaultValue: 3 } };
