import "@culmen/css/card.css";
import "@culmen/css/sparkline.css";
import "@culmen/css/stat.css";
import "@culmen/css/table.css";
import spec from "@culmen/core/specs/sparkline";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Card } from "../card/card.tsx";
import { Stat } from "../stat/stat.tsx";
import { withIcons } from "../story-support/icons.tsx";
import { Table } from "../table/table.tsx";
import { Sparkline } from "./sparkline.tsx";

const revenue = [31, 34, 33, 39, 42, 48];

const meta = {
  title: "Components/Data display/Sparkline",
  component: Sparkline,
  decorators: [withIcons],
  parameters: { spec },
  args: { values: revenue, label: "Revenue rose from $31k to $48k in six weeks" },
  render: (args) => (
    <div style={{ "inline-size": "12rem" }}>
      <Sparkline {...args} />
    </div>
  ),
} satisfies Meta<typeof Sparkline>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const InsideStat: Story = {
  render: () => (
    <Card.Root style={{ "inline-size": "16rem" }}>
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

const services = [
  { name: "Search", trend: [20, 22, 21, 24, 23, 26], summary: "Latency up from 20 to 26 ms" },
  { name: "Checkout", trend: [48, 44, 45, 40, 38, 35], summary: "Latency down from 48 to 35 ms" },
  { name: "Exports", trend: [12, 12, 12, 12, 12, 12], summary: "Latency steady at 12 ms" },
];

export const InTable: Story = {
  render: () => (
    <div style={{ "inline-size": "22rem" }}>
      <Table.Root>
        <Table.Head>
          <Table.Row>
            <Table.Header>Service</Table.Header>
            <Table.Header align="end">Latency</Table.Header>
            <Table.Header>Last six weeks</Table.Header>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          <For each={services}>
            {(service) => (
              <Table.Row>
                <Table.Header scope="row">{service.name}</Table.Header>
                <Table.Cell align="end">{service.trend.at(-1)} ms</Table.Cell>
                <Table.Cell>
                  <Sparkline values={service.trend} tone="neutral" label={service.summary} />
                </Table.Cell>
              </Table.Row>
            )}
          </For>
        </Table.Body>
      </Table.Root>
    </div>
  ),
};
