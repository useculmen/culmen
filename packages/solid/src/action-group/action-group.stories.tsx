import "@culmen/css/action-group.css";
import spec from "@culmen/core/specs/action-group";
import {
  addIcon,
  copyIcon,
  deleteIcon,
  downloadIcon,
  helpIcon,
  refreshIcon,
  searchIcon,
  uploadIcon,
} from "@culmen/icons";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ActionGroup } from "./index.ts";

const width = (inlineSize: string) => ({
  "container-type": "inline-size" as const,
  "inline-size": `min(${inlineSize}, calc(100vw - 2rem))`,
});

const meta = {
  title: "Components/Actions/ActionGroup",
  component: ActionGroup,
  parameters: { spec },
  args: {
    actions: [
      { value: "import", label: "Import", icon: uploadIcon },
      { value: "export", label: "Export", icon: downloadIcon },
      { value: "new", label: "New order", icon: addIcon, primary: true },
    ],
  },
  render: (args) => (
    <div style={width("44rem")}>
      <ActionGroup {...args} />
    </div>
  ),
} satisfies Meta<typeof ActionGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = { parameters: { phoneHeight: 160 } };

export const Folded: Story = {
  render: (args) => (
    <div style={width("20rem")}>
      <ActionGroup {...args} />
    </div>
  ),
};

export const IconsAndShortcuts: Story = {
  args: {
    actions: [
      {
        value: "search",
        label: "Search everything",
        icon: searchIcon,
        labelHidden: true,
        keys: "mod+k",
      },
      { value: "help", label: "Keyboard shortcuts", icon: helpIcon, labelHidden: true, keys: "?" },
      { value: "new", label: "New issue", icon: addIcon, primary: true, keys: "c" },
    ],
  },
};

export const DisabledAction: Story = {
  args: {
    actions: [
      { value: "copy", label: "Copy the link", icon: copyIcon },
      { value: "delete", label: "Delete the order", icon: deleteIcon, disabled: true },
      { value: "ship", label: "Ship", primary: true },
    ],
  },
};

export const OneOtherAction: Story = {
  args: {
    actions: [
      { value: "refresh", label: "Refresh", icon: refreshIcon },
      { value: "new", label: "New order", icon: addIcon, primary: true },
    ],
  },
  render: (args) => (
    <div style={width("20rem")}>
      <ActionGroup {...args} />
    </div>
  ),
};
