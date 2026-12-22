import "@culmen/css/field.css";
import "@culmen/css/slider.css";
import spec from "@culmen/core/specs/slider";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Slider } from "./slider.tsx";

const meta = {
  title: "Components/Forms/Slider",
  component: Slider,
  parameters: { spec },
  args: { label: "Volume", description: "Applies to every speaker.", defaultValue: 60 },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "20rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Slider>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Percent: Story = {
  args: {
    label: "Opacity",
    description: undefined,
    min: 0,
    max: 1,
    step: 0.05,
    defaultValue: 0.35,
    format: { style: "percent" },
    locale: "en-US",
  },
};

export const Invalid: Story = {
  args: { invalid: true, defaultValue: 95, error: "Keep the volume under 90 at night." },
};

export const Disabled: Story = { args: { disabled: true } };
