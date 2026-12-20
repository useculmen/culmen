import "@culmen/css/alert.css";
import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/chart.css";
import "@culmen/css/command-palette.css";
import "@culmen/css/dialog.css";
import "@culmen/css/empty.css";
import "@culmen/css/grid.css";
import "@culmen/css/heading.css";
import "@culmen/css/kbd.css";
import "@culmen/css/live-region.css";
import "@culmen/css/skeleton.css";
import "@culmen/css/stack.css";
import "@culmen/css/table.css";
import "@culmen/css/tabs.css";
import "@culmen/css/text.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import { shortcuts, useShortcut, useShortcutHint } from "@ui-sdk/solid/shortcuts";
import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Alert } from "../alert/alert.tsx";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { Card } from "../card/card.tsx";
import { Chart } from "../chart/chart.tsx";
import { CommandPalette } from "../command-palette/command-palette.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Empty } from "../empty/empty.tsx";
import { Grid } from "../grid/grid.tsx";
import { Heading } from "../heading/heading.tsx";
import { Kbd } from "../kbd/kbd.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { Stack } from "../stack/stack.tsx";
import { Table } from "../table/table.tsx";
import { Tabs } from "../tabs/tabs.tsx";
import { Text } from "../text/text.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";

const metrics = [
  { value: "revenue", label: "Revenue", total: 48250, change: 12.4, unit: "$" },
  { value: "orders", label: "Orders", total: 1284, change: 4.1, unit: "" },
  { value: "refunds", label: "Refunds", total: 37, change: -8.6, unit: "" },
] as const;

type Metric = (typeof metrics)[number]["value"];

const ranges = [
  { value: "7d", label: "7 days", points: 7, scale: 0.25 },
  { value: "30d", label: "30 days", points: 10, scale: 1 },
  { value: "90d", label: "90 days", points: 12, scale: 3 },
] as const;

type Range = (typeof ranges)[number]["value"];

const shape = [0.62, 0.7, 0.66, 0.81, 0.77, 0.9, 0.86, 1, 0.94, 1.08, 1.02, 1.15];

const products = [
  { name: "Trail pack 30 L", orders: 312, revenue: 14040, trend: "up" },
  { name: "Ridge tent, two person", orders: 141, revenue: 12690, trend: "up" },
  { name: "Summit stove", orders: 268, revenue: 9380, trend: "down" },
  { name: "Canyon bottle 1 L", orders: 407, revenue: 6105, trend: "up" },
] as const;

interface Place {
  metric: Metric;
  range: Range;
}

const home: Place = { metric: "revenue", range: "30d" };

const encode = (place: Place) => `#${new URLSearchParams({ ...place })}`;

const decode = (hash: string, fallback: Place): Place => {
  const params = new URLSearchParams(hash.slice(1));
  const metric = metrics.find((entry) => entry.value === params.get("metric"));
  const range = ranges.find((entry) => entry.value === params.get("range"));
  return metric === undefined && range === undefined
    ? fallback
    : { metric: metric?.value ?? fallback.metric, range: range?.value ?? fallback.range };
};

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const amount = (value: number, unit: string) => `${unit}${whole.format(value)}`;

const describedShortcuts = () =>
  shortcuts.list().filter((shortcut) => shortcut.description !== undefined);

type Load = "ready" | "loading" | "failed";

function Dashboard(props: { initial?: Partial<Place>; load?: Load; empty?: boolean }) {
  const fallback = () => ({ ...home, ...props.initial });
  const [place, setPlace] = createSignal(() => decode(location.hash, fallback()));
  const [load, setLoad] = createSignal(() => props.load ?? "ready");
  const [help, setHelp] = createSignal(false);
  const [palette, setPalette] = createSignal(false);
  const [said, setSaid] = createSignal("");
  const paletteHint = useShortcutHint("mod+k");

  const go = (next: Partial<Place>) => {
    const target = { ...place(), ...next };
    history.replaceState(null, "", encode(target));
    setPlace(target);
  };

  const sync = () => setPlace(decode(location.hash, fallback()));

  onSettled(() => {
    addEventListener("hashchange", sync);
    return () => {
      removeEventListener("hashchange", sync);
      history.replaceState(null, "", location.pathname + location.search);
    };
  });

  const range = createMemo(() => ranges.find((entry) => entry.value === place().range)!);
  const metric = createMemo(() => metrics.find((entry) => entry.value === place().metric)!);
  const series = createMemo(() =>
    shape.slice(0, range().points).map((weight, index) => ({
      period: `${index + 1}`,
      value: Math.round((metric().total * range().scale * weight) / range().points),
    })),
  );

  const refresh = () => {
    setLoad("ready");
    setSaid(`${metric().label} for the last ${range().label} is up to date`);
  };

  const pick = (value: Metric) => () => go({ metric: value });

  useShortcut("1", pick("revenue"), { description: "Show revenue" });
  useShortcut("2", pick("orders"), { description: "Show orders" });
  useShortcut("3", pick("refunds"), { description: "Show refunds" });
  useShortcut("r", refresh, { description: "Refresh the figures" });
  useShortcut("?", () => setHelp(true), { description: "Show keyboard shortcuts" });

  const act = (value: string) => {
    if (value === "refresh") refresh();
    else if (value === "shortcuts") setHelp(true);
    else if (value.startsWith("range:")) go({ range: value.slice(6) as Range });
    else go({ metric: value as Metric });
  };

  return (
    <div
      style={{
        "inline-size": "78rem",
        "block-size": "45.5rem",
        "box-sizing": "border-box",
        padding: "1.5rem 2rem",
        overflow: "auto",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
      }}
    >
      <Stack gap="6">
        <header>
          <Stack direction="row" align="center" gap="3">
            <Stack gap="1" style={{ flex: 1 }}>
              <Heading level={1} size="xl">
                Store overview
              </Heading>
              <Text tone="muted">Sales across every channel.</Text>
            </Stack>
            <ToggleGroup
              aria-label="Time range"
              value={[range().value]}
              deselectable={false}
              onValueChange={(value: string[]) => go({ range: (value[0] ?? "30d") as Range })}
            >
              <For each={ranges}>
                {(entry) => (
                  <Toggle variant="outline" value={entry.value}>
                    {entry.label}
                  </Toggle>
                )}
              </For>
            </ToggleGroup>
            <Button variant="outline" aria-keyshortcuts="R" onClick={refresh}>
              Refresh <Kbd>R</Kbd>
            </Button>
            <Button variant="outline" onClick={() => setPalette(true)}>
              Commands <Kbd>{paletteHint.text()}</Kbd>
            </Button>
            <Button
              variant="ghost"
              aria-label="Keyboard shortcuts"
              aria-keyshortcuts="?"
              onClick={() => setHelp(true)}
            >
              ?
            </Button>
          </Stack>
        </header>
        <Show when={load() === "failed"}>
          <Alert.Root variant="danger">
            <Alert.Title>The figures did not load</Alert.Title>
            <Alert.Description>
              <Stack gap="2" align="start">
                The server did not answer. Nothing was changed.
                <Button variant="outline" size="sm" onClick={refresh}>
                  Try again
                </Button>
              </Stack>
            </Alert.Description>
          </Alert.Root>
        </Show>
        <Show when={load() === "loading"}>
          <Stack gap="6" role="status" aria-busy="true" aria-label="Loading the figures">
            <Grid columns="3">
              <For each={metrics}>
                {() => (
                  <Card.Root>
                    <Card.Content>
                      <Stack gap="3">
                        <Skeleton shape="text" style={{ "inline-size": "40%" }} />
                        <Skeleton style={{ "block-size": "2rem", "inline-size": "60%" }} />
                      </Stack>
                    </Card.Content>
                  </Card.Root>
                )}
              </For>
            </Grid>
            <Skeleton style={{ "block-size": "18rem" }} />
          </Stack>
        </Show>
        <Show when={load() === "ready" && props.empty}>
          <Empty.Root>
            <h2 class="culmen-empty__title">No sales yet</h2>
            <Empty.Description>
              Figures show up here after your first order comes in.
            </Empty.Description>
            <Empty.Actions>
              <Button>Add a product</Button>
            </Empty.Actions>
          </Empty.Root>
        </Show>
        <Show when={load() === "ready" && !props.empty}>
          <section aria-labelledby="figures-title">
            <Stack gap="3">
              <Heading id="figures-title" level={2} size="md">
                Last {range().label}
              </Heading>
              <Grid columns="3">
                <For each={metrics}>
                  {(entry) => (
                    <Card.Root>
                      <Card.Header>
                        <Card.Description>{entry.label}</Card.Description>
                        <Card.Title>{amount(entry.total * range().scale, entry.unit)}</Card.Title>
                      </Card.Header>
                      <Card.Content>
                        <Badge variant={entry.change > 0 ? "success" : "danger"}>
                          {entry.change > 0 ? "Up" : "Down"} {Math.abs(entry.change)}%
                        </Badge>
                      </Card.Content>
                    </Card.Root>
                  )}
                </For>
              </Grid>
            </Stack>
          </section>
          <Grid columns="2">
            <section aria-labelledby="trend-title">
              <Stack gap="3">
                <Heading id="trend-title" level={2} size="md">
                  Trend
                </Heading>
                <Tabs.Root
                  value={metric().value}
                  onValueChange={(value) => go({ metric: (value ?? "revenue") as Metric })}
                >
                  <Tabs.List aria-label="Metric">
                    <For each={metrics}>
                      {(entry, index) => (
                        <Tabs.Tab value={entry.value} aria-keyshortcuts={`${index() + 1}`}>
                          {entry.label}
                        </Tabs.Tab>
                      )}
                    </For>
                  </Tabs.List>
                  <For each={metrics}>
                    {(entry) => (
                      <Tabs.Panel value={entry.value}>
                        <Show when={metric().value === entry.value}>
                          <Chart
                            aria-label={`${entry.label} over the last ${range().label}`}
                            kind="area"
                            data={series()}
                            x="period"
                            xLabel="Period"
                            series={[{ key: "value", label: entry.label }]}
                            format={(value) => amount(value, entry.unit)}
                          />
                        </Show>
                      </Tabs.Panel>
                    )}
                  </For>
                </Tabs.Root>
              </Stack>
            </section>
            <section aria-labelledby="products-title">
              <Stack gap="3">
                <Heading id="products-title" level={2} size="md">
                  Top products
                </Heading>
                <Table.Root>
                  <Table.Caption>By revenue, last {range().label}</Table.Caption>
                  <Table.Head>
                    <Table.Row>
                      <Table.Header>Product</Table.Header>
                      <Table.Header>Orders</Table.Header>
                      <Table.Header>Revenue</Table.Header>
                      <Table.Header>Trend</Table.Header>
                    </Table.Row>
                  </Table.Head>
                  <Table.Body>
                    <For each={products}>
                      {(product) => (
                        <Table.Row>
                          <Table.Cell>{product.name}</Table.Cell>
                          <Table.Cell>{whole.format(product.orders * range().scale)}</Table.Cell>
                          <Table.Cell>{amount(product.revenue * range().scale, "$")}</Table.Cell>
                          <Table.Cell>
                            <Badge variant={product.trend === "up" ? "success" : "warning"}>
                              {product.trend === "up" ? "Rising" : "Falling"}
                            </Badge>
                          </Table.Cell>
                        </Table.Row>
                      )}
                    </For>
                  </Table.Body>
                </Table.Root>
              </Stack>
            </section>
          </Grid>
        </Show>
      </Stack>
      <LiveRegion>{said()}</LiveRegion>
      <CommandPalette
        shortcut="mod+k"
        open={palette()}
        onOpenChange={setPalette}
        onAction={act}
        items={[
          {
            type: "group",
            label: "Actions",
            items: [
              { value: "refresh", label: "Refresh the figures", shortcut: "r" },
              { value: "shortcuts", label: "Show keyboard shortcuts", shortcut: "?" },
            ],
          },
          {
            type: "group",
            label: "Metric",
            items: metrics.map((entry, index) => ({
              value: entry.value,
              label: `Show ${entry.label.toLowerCase()}`,
              shortcut: `${index + 1}`,
            })),
          },
          {
            type: "group",
            label: "Time range",
            items: ranges.map((entry) => ({
              value: `range:${entry.value}`,
              label: `Last ${entry.label}`,
            })),
          },
        ]}
      />
      <Dialog.Root open={help()} onOpenChange={setHelp}>
        <Dialog.Content size="sm">
          <Dialog.Title>Keyboard shortcuts</Dialog.Title>
          <Dialog.Description>They pause while you type in a field.</Dialog.Description>
          <dl
            style={{
              display: "grid",
              "grid-template-columns": "1fr auto",
              gap: "0.5rem 1rem",
              margin: 0,
            }}
          >
            <Show when={help()}>
              <For each={describedShortcuts()}>
                {(shortcut) => (
                  <>
                    <dt>{shortcut.description}</dt>
                    <dd style={{ margin: 0 }}>
                      <Kbd>{shortcut.hint}</Kbd>
                    </dd>
                  </>
                )}
              </For>
            </Show>
          </dl>
          <Dialog.Actions>
            <Dialog.Close>Done</Dialog.Close>
          </Dialog.Actions>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
}

const meta = {
  title: "Blocks/Analytics dashboard",
  parameters: { screenshot: { width: 1280, height: 760 }, layout: "fullscreen" },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const DashboardRevenue: Story = { render: () => <Dashboard /> };

export const DashboardOrdersQuarter: Story = {
  render: () => <Dashboard initial={{ metric: "orders", range: "90d" }} />,
};

export const DashboardLoading: Story = { render: () => <Dashboard load="loading" /> };

export const DashboardLoadFailed: Story = { render: () => <Dashboard load="failed" /> };

export const DashboardNoSales: Story = { render: () => <Dashboard empty /> };
