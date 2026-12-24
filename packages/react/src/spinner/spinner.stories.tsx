import "@culmen/css/spinner.css";
import spec from "@culmen/core/specs/spinner";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Spinner } from "./spinner.tsx";

const meta = {
  title: "Components/Feedback/Spinner",
  component: Spinner,
  parameters: { spec },
  args: { label: "Loading results" },
} satisfies Meta<typeof Spinner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
      {spec.props.size.type.map((size) => (
        <Spinner key={size} size={size} label="Loading" />
      ))}
    </div>
  ),
};
