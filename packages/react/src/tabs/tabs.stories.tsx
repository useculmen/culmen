import "@culmen/css/tabs.css";
import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/field.css";
import "@culmen/css/stack.css";
import "@culmen/css/text-field.css";
import spec from "@culmen/core/specs/tabs";
import { useState } from "react";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button.tsx";
import { Card } from "../card/index.ts";
import { TextField } from "../text-field/text-field.tsx";
import { Tabs, type TabsProps } from "./index.ts";

const meta = {
  title: "Components/Navigation/Tabs",
  component: Tabs,
  parameters: { spec },
  args: {
    onValueChange: fn(),
    label: "Snippet",
    items: [
      {
        value: "preview",
        label: "Preview",
        content: "The rendered component, in light and dark mode.",
      },
      { value: "code", label: "Code", content: "The source that renders it." },
      {
        value: "tests",
        label: "Tests",
        content: "The conformance suite it passes.",
        disabled: true,
      },
    ],
  },
  render: (args) => (
    <div style={{ inlineSize: "22rem" }}>
      <Tabs {...args} />
    </div>
  ),
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const HorizontalTabs: Story = {};

export const VerticalTabs: Story = { args: { orientation: "vertical" } };

export const SecondTabSelected: Story = { args: { defaultValue: "code" } };

const files = ["readme.md", "package.json", "button.tsx", "button.css", "button.test.tsx"];

function ClosableFilesExample(props: TabsProps) {
  const [open, setOpen] = useState(files);
  return (
    <div style={{ inlineSize: "22rem" }}>
      <Tabs
        {...props}
        label="Open files"
        items={open.map((file) => ({
          value: file,
          label: file,
          content: `The text of ${file}.`,
          closable: true,
        }))}
        onItemClose={(value) => setOpen((all) => all.filter((file) => file !== value))}
      />
    </div>
  );
}

export const ClosableFiles: Story = { render: (args) => <ClosableFilesExample {...args} /> };

function SettingsPanelsExample({ label: _label, items: _items, ...rest }: TabsProps) {
  const [tab, setTab] = useState<string | null>("profile");
  return (
    <div style={{ inlineSize: "22rem" }}>
      <Tabs.Root
        {...rest}
        value={tab}
        onValueChange={(next, details) => {
          setTab(next);
          rest.onValueChange?.(next, details);
        }}
      >
        <Tabs.List aria-label="Settings">
          <Tabs.Tab value="profile">Profile</Tabs.Tab>
          <Tabs.Tab value="notifications">Notifications</Tabs.Tab>
          <Tabs.Tab value="billing" disabled>
            Billing
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="profile">
          <Card.Root>
            <Card.Header>
              <Card.Title>Profile</Card.Title>
              <Card.Description>How your name appears to your team.</Card.Description>
            </Card.Header>
            <Card.Content>
              <div className="culmen-stack" data-gap="4">
                <TextField label="Display name" defaultValue="Ada Lovelace" />
              </div>
            </Card.Content>
            <Card.Footer>
              <Button>Save</Button>
            </Card.Footer>
          </Card.Root>
        </Tabs.Panel>
        <Tabs.Panel value="notifications">Choose which events send you an email.</Tabs.Panel>
        <Tabs.Panel value="billing">Manage your plan and invoices.</Tabs.Panel>
      </Tabs.Root>
    </div>
  );
}

export const SettingsPanels: Story = { render: (args) => <SettingsPanelsExample {...args} /> };
