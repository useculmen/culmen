import "@culmen/css/breadcrumb.css";
import spec from "@culmen/core/specs/breadcrumb";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Breadcrumb } from "./breadcrumb.tsx";

const meta = {
  title: "Components/Navigation/Breadcrumb",
  component: Breadcrumb.Root,
  parameters: { spec },
  render: (args) => (
    <Breadcrumb.Root {...args}>
      <Breadcrumb.Item href="#">Home</Breadcrumb.Item>
      <Breadcrumb.Item href="#">Projects</Breadcrumb.Item>
      <Breadcrumb.Item href="#">Culmen</Breadcrumb.Item>
      <Breadcrumb.Item current>Settings</Breadcrumb.Item>
    </Breadcrumb.Root>
  ),
} satisfies Meta<typeof Breadcrumb.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Chevron: Story = {};

export const Slash: Story = { args: { separator: "slash" } };

export const Narrow: Story = {
  render: (args) => (
    <div style={{ "inline-size": "14rem" }}>
      <Breadcrumb.Root {...args}>
        <Breadcrumb.Item href="#">Home</Breadcrumb.Item>
        <Breadcrumb.Item href="#">Organization settings</Breadcrumb.Item>
        <Breadcrumb.Item current>Members and permissions</Breadcrumb.Item>
      </Breadcrumb.Root>
    </div>
  ),
};
