import "@culmen/css/button.css";
import "@culmen/css/button-group.css";
import spec from "@culmen/core/specs/button-group";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { ButtonGroup } from "./button-group.tsx";

const meta = {
  title: "Components/Actions/ButtonGroup",
  component: ButtonGroup,
  parameters: { spec },
} satisfies Meta<typeof ButtonGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  render: (args) => (
    <ButtonGroup {...args} aria-label="Text alignment">
      <Button variant="outline">Left</Button>
      <Button variant="outline">Center</Button>
      <Button variant="outline">Right</Button>
    </ButtonGroup>
  ),
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  render: (args) => (
    <ButtonGroup {...args} aria-label="Zoom">
      <Button variant="outline">Zoom in</Button>
      <Button variant="outline">Reset</Button>
      <Button variant="outline">Zoom out</Button>
    </ButtonGroup>
  ),
};
