import "@culmen/css/card.css";
import "@culmen/css/sparkline.css";
import "@culmen/css/stat.css";
import spec from "@culmen/core/specs/sparkline";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "../card/index.ts";
import { Stat } from "../stat/index.ts";
import { Sparkline } from "./sparkline.tsx";

const revenue = [31, 34, 33, 39, 42, 48];

const meta = {
  title: "Components/Data display/Sparkline",
  component: Sparkline,
  parameters: { spec },
  args: { values: revenue, label: "Revenue rose from $31k to $48k in six weeks" },
  render: (args) => (
    <div style={{ inlineSize: "12rem" }}>
      <Sparkline {...args} />
    </div>
  ),
} satisfies Meta<typeof Sparkline>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const InsideStat: Story = {
  render: () => (
    <Card.Root style={{ inlineSize: "16rem" }}>
      <Card.Content>
        <Stat.Root tone="positive">
          <Stat.Label>Revenue</Stat.Label>
          <Stat.Value>$48,250</Stat.Value>
          <Stat.Change trend="up">Up 12.4% from last month</Stat.Change>
          <Sparkline values={revenue} tone="positive" area decorative />
        </Stat.Root>
      </Card.Content>
    </Card.Root>
  ),
};
