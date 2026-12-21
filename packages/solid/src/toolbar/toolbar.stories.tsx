import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import "@culmen/css/toolbar.css";
import spec from "@culmen/core/specs/toolbar";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Icon } from "../icon/icon.tsx";
import { withIcons } from "../story-support/icons.tsx";
import { Toolbar } from "./toolbar.tsx";

const meta = {
  title: "Components/Actions/Toolbar",
  component: Toolbar.Root,
  parameters: { spec },
  decorators: [withIcons],
  render: (args) => (
    <Toolbar.Root aria-label="Formatting" {...args}>
      <Toolbar.Group aria-label="Text style">
        <Toolbar.Button aria-label="Bold" aria-pressed="true">
          <Icon name="bold" decorative />
        </Toolbar.Button>
        <Toolbar.Button aria-label="Italic" aria-pressed="false">
          <Icon name="italic" decorative />
        </Toolbar.Button>
      </Toolbar.Group>
      <Toolbar.Separator />
      <Toolbar.Group aria-label="Insert">
        <Toolbar.Button>Link</Toolbar.Button>
      </Toolbar.Group>
      <Toolbar.Separator />
      <Toolbar.Link href="#">Help</Toolbar.Link>
    </Toolbar.Root>
  ),
} satisfies Meta<typeof Toolbar.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};

export const Vertical: Story = { args: { orientation: "vertical" } };
