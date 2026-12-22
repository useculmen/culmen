import "@culmen/css/range-slider.css";
import spec from "@culmen/core/specs/range-slider";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { RangeSlider } from "./range-slider.tsx";

const meta = {
  title: "Components/Forms/RangeSlider",
  component: RangeSlider,
  parameters: { spec },
  args: { label: "Price", description: "Per night, before taxes.", defaultValue: [25, 75] },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "20rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RangeSlider>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Currency: Story = {
  args: {
    min: 0,
    max: 500,
    step: 10,
    defaultValue: [80, 240],
    format: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
    locale: "en-US",
  },
};

export const Invalid: Story = {
  args: { invalid: true, defaultValue: [48, 52], error: "Widen the range to see results." },
};

export const Disabled: Story = { args: { disabled: true } };
