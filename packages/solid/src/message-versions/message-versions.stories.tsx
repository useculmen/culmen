import "@culmen/css/message-versions.css";
import spec from "@culmen/core/specs/message-versions";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { MessageVersions } from "./message-versions.tsx";

const meta = {
  title: "Components/Conversation/MessageVersions",
  component: MessageVersions,
  parameters: { spec },
  args: { defaultValue: 2, total: 3 },
} satisfies Meta<typeof MessageVersions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const First: Story = { args: { defaultValue: 1 } };

export const Last: Story = { args: { defaultValue: 3 } };
