import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import spec from "@culmen/core/specs/toggle-group";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Toggle } from "../toggle/toggle.tsx";
import { ToggleGroup } from "./toggle-group.tsx";

const meta = {
  title: "Components/Actions/ToggleGroup",
  component: ToggleGroup,
  parameters: { spec },
} satisfies Meta<typeof ToggleGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Single: Story = {
  render: (args) => (
    <ToggleGroup
      {...args}
      aria-label="Text alignment"
      defaultValue={["start"]}
      deselectable={false}
    >
      <Toggle variant="outline" value="start">
        Start
      </Toggle>
      <Toggle variant="outline" value="center">
        Center
      </Toggle>
      <Toggle variant="outline" value="end">
        End
      </Toggle>
    </ToggleGroup>
  ),
};

export const Multiple: Story = {
  render: (args) => (
    <ToggleGroup {...args} multiple aria-label="Text formatting" defaultValue={["bold", "italic"]}>
      <Toggle value="bold">Bold</Toggle>
      <Toggle value="italic">Italic</Toggle>
      <Toggle value="underline">Underline</Toggle>
    </ToggleGroup>
  ),
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  render: (args) => (
    <ToggleGroup {...args} aria-label="View" defaultValue={["list"]}>
      <Toggle variant="outline" value="list">
        List
      </Toggle>
      <Toggle variant="outline" value="grid">
        Grid
      </Toggle>
      <Toggle variant="outline" value="board" disabled>
        Board
      </Toggle>
    </ToggleGroup>
  ),
};
