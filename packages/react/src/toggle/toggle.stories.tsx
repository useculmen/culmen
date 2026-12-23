import "@culmen/css/toggle.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/toggle";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Toggle } from "./toggle.tsx";

const meta = {
  title: "Components/Actions/Toggle",
  component: Toggle,
  parameters: { spec },
  args: { children: "Bold" },
} satisfies Meta<typeof Toggle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className="culmen-stack" data-direction="row" data-gap="2" data-align="center">
      <Toggle>Bold</Toggle>
      <Toggle defaultPressed>Italic</Toggle>
      <Toggle variant="outline">Underline</Toggle>
      <Toggle variant="outline" defaultPressed>
        Code
      </Toggle>
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div className="culmen-stack" data-direction="row" data-gap="2" data-align="center">
      {spec.props.size.type.map((size) => (
        <Toggle key={size} {...args} variant="outline" size={size}>
          {size}
        </Toggle>
      ))}
    </div>
  ),
};

export const Disabled: Story = {
  render: (args) => (
    <div className="culmen-stack" data-direction="row" data-gap="2" data-align="center">
      <Toggle {...args} disabled>
        Bold
      </Toggle>
      <Toggle {...args} disabled defaultPressed>
        Italic
      </Toggle>
      <Toggle {...args} variant="outline" disabled>
        Code
      </Toggle>
    </div>
  ),
};
