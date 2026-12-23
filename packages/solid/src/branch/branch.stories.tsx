import "@culmen/css/branch.css";
import spec from "@culmen/core/specs/branch";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Branch } from "./branch.tsx";

const meta = {
  title: "Components/Conversation/Branch",
  component: Branch,
  parameters: { spec },
  args: { defaultValue: 2, total: 3 },
} satisfies Meta<typeof Branch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const First: Story = { args: { defaultValue: 1 } };

export const Last: Story = { args: { defaultValue: 3 } };
