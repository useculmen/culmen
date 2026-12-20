import "@culmen/css/app-shell.css";
import spec from "@culmen/core/specs/app-shell";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppShell } from "./app-shell.tsx";

const meta = {
  title: "Components/Layout/AppShell",
  component: AppShell.Root,
  parameters: { spec },
  render: (args) => (
    <div style={{ "inline-size": "22rem", "block-size": "12rem", overflow: "auto" }}>
      <AppShell.Root {...args}>
        <AppShell.Header>
          <strong>Culmen</strong>
        </AppShell.Header>
        <AppShell.Main>
          <div style={{ padding: "1rem" }}>Welcome back. Your projects are below.</div>
        </AppShell.Main>
      </AppShell.Root>
    </div>
  ),
} satisfies Meta<typeof AppShell.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SingleColumn: Story = {};
