import "@culmen/css/button.css";
import "@culmen/css/drawer.css";
import "@culmen/css/text-field.css";
import spec from "@culmen/core/specs/drawer";
import { downloadIcon, externalLinkIcon } from "@culmen/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TextField } from "../text-field/text-field.tsx";
import { Drawer } from "./index.ts";
import type { DrawerRootProps } from "./types.ts";

const Filters = () => (
  <>
    <Drawer.Header>
      <Drawer.Title>Filters</Drawer.Title>
      <Drawer.Description>Narrow the list of projects by owner and status.</Drawer.Description>
    </Drawer.Header>
    <Drawer.Body>
      <TextField label="Owner" name="owner" />
    </Drawer.Body>
    <Drawer.Footer>
      <Drawer.Close variant="outline">Done</Drawer.Close>
    </Drawer.Footer>
  </>
);

const actions = [
  { id: "download", label: "Download", icon: downloadIcon, onSelect: () => {} },
  { id: "open", label: "Open full page", icon: externalLinkIcon, onSelect: () => {} },
];

const terms = [
  "You keep the rights to everything you upload.",
  "We store your files only to run the service for you.",
  "You can export your files at any time, in the format you uploaded them in.",
  "You can delete your account from the settings page.",
  "We delete your files within 30 days after you close your account.",
  "We tell you by email before a change to these terms takes effect.",
  "Do not upload files that you have no right to share.",
  "You can invite other people, and you decide what each of them can see.",
  "We fix faults as fast as we can and post each one on the status page.",
  "Write to support if you have a question about these terms.",
];

const Terms = () => (
  <>
    <Drawer.Header expandable>
      <Drawer.Title>Terms of use</Drawer.Title>
      <Drawer.Description>Read the terms before you accept them.</Drawer.Description>
    </Drawer.Header>
    <Drawer.Body>
      {terms.map((term) => (
        <p key={term} style={{ margin: 0 }}>
          {term}
        </p>
      ))}
    </Drawer.Body>
    <Drawer.Footer>
      <Drawer.Close variant="outline">Decline</Drawer.Close>
      <Drawer.Close>Accept</Drawer.Close>
    </Drawer.Footer>
  </>
);

const meta = {
  title: "Components/Overlays/Drawer",
  component: Drawer.Root,
  parameters: { spec },
  args: { side: "right", size: "md" },
  render: (args: DrawerRootProps) => (
    <Drawer.Root {...args}>
      <Drawer.Trigger variant="outline">Filters</Drawer.Trigger>
      <Drawer.Content>
        <Filters />
      </Drawer.Content>
    </Drawer.Root>
  ),
} satisfies Meta<typeof Drawer.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Heights: Story = {
  args: { defaultOpen: true, side: "bottom", snapPoints: [0.5, 0.9] },
  parameters: { screenshot: { width: 416, height: 640 } },
  render: (args: DrawerRootProps) => (
    <div style={{ blockSize: "36rem", inlineSize: "min(24rem, 90vi)" }}>
      <Drawer.Root {...args}>
        <Drawer.Trigger variant="outline">Terms of use</Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Handle />
          <Terms />
        </Drawer.Content>
      </Drawer.Root>
    </div>
  ),
};

export const LongContent: Story = {
  args: { defaultOpen: true },
  parameters: { screenshot: { width: 800, height: 480 } },
  render: (args: DrawerRootProps) => (
    <Drawer.Root {...args}>
      <Drawer.Trigger variant="outline">Terms of use</Drawer.Trigger>
      <Drawer.Content>
        <Terms />
      </Drawer.Content>
    </Drawer.Root>
  ),
};

export const Nested: Story = {
  args: { defaultOpen: true, size: "lg" },
  parameters: { screenshot: { width: 1000, height: 480 } },
  render: (args: DrawerRootProps) => (
    <Drawer.Root {...args}>
      <Drawer.Trigger variant="outline">Invoice 1041</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Header actions={actions} expandable>
          <Drawer.Title>Invoice 1041</Drawer.Title>
          <Drawer.Description>Paid on October 21, 2026</Drawer.Description>
        </Drawer.Header>
        <Drawer.Body>
          <p style={{ margin: 0 }}>Design review for Acme Studio, $1,555.00.</p>
          <Drawer.Root size="sm">
            <Drawer.Trigger variant="outline">Edit customer</Drawer.Trigger>
            <Drawer.Content>
              <Drawer.Header>
                <Drawer.Title>Edit customer</Drawer.Title>
              </Drawer.Header>
              <Drawer.Body>
                <TextField label="Name" name="name" defaultValue="Acme Studio" />
              </Drawer.Body>
              <Drawer.Footer>
                <Drawer.Close variant="outline">Cancel</Drawer.Close>
                <Drawer.Close>Save</Drawer.Close>
              </Drawer.Footer>
            </Drawer.Content>
          </Drawer.Root>
        </Drawer.Body>
        <Drawer.Footer>
          <Drawer.Close variant="outline">Done</Drawer.Close>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  ),
};

export const Details: Story = {
  args: { defaultOpen: true },
  parameters: { screenshot: { width: 800, height: 480 } },
  render: (args: DrawerRootProps) => (
    <Drawer.Root {...args}>
      <Drawer.Trigger variant="outline">Invoice 1041</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Header actions={actions} expandable>
          <Drawer.Title>Invoice 1041</Drawer.Title>
          <Drawer.Description>Paid on October 21, 2026</Drawer.Description>
        </Drawer.Header>
        <Drawer.Body>
          <p style={{ margin: 0 }}>Design review for Acme Studio, $1,555.00.</p>
          <p style={{ margin: 0 }}>
            The receipt goes to billing@example.com when the payment clears.
          </p>
        </Drawer.Body>
        <Drawer.Footer>
          <Drawer.Close variant="outline">Refund</Drawer.Close>
          <Drawer.Close>Send receipt</Drawer.Close>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  ),
};

export const Form: Story = {
  args: { defaultOpen: true, size: "sm" },
  parameters: { screenshot: { width: 800, height: 480 } },
  render: (args: DrawerRootProps) => (
    <Drawer.Root {...args}>
      <Drawer.Trigger variant="outline">Edit customer</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Header actions={actions}>
          <Drawer.Title>Edit customer</Drawer.Title>
        </Drawer.Header>
        <form>
          <Drawer.Body>
            <TextField label="Name" name="name" defaultValue="Acme Studio" />
            <TextField label="Email" name="email" type="email" defaultValue="billing@example.com" />
          </Drawer.Body>
          <Drawer.Footer>
            <Drawer.Close variant="outline">Cancel</Drawer.Close>
            <Drawer.Close>Save</Drawer.Close>
          </Drawer.Footer>
        </form>
      </Drawer.Content>
    </Drawer.Root>
  ),
};
