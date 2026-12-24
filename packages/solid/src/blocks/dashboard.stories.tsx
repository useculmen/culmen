import "@culmen/css/app-shell.css";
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
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/kbd.css";
import "@culmen/css/shortcut-list.css";
import "@culmen/css/live-region.css";
import "@culmen/css/segmented-bar.css";
import "@culmen/css/skeleton.css";
import "@culmen/css/sparkline.css";
import "@culmen/css/stack.css";
import "@culmen/css/stat.css";
import "@culmen/css/table.css";
import "@culmen/css/tabs.css";
import "@culmen/css/text.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import "@culmen/css/tooltip.css";
import { useShortcut } from "@ui-sdk/solid/shortcuts";
import { urlText } from "@culmen/core/url-state";
import { createMemo, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppShell } from "../app-shell/app-shell.tsx";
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
import { IconButton } from "../icon-button/icon-button.tsx";
import { ShortcutList } from "../shortcut-list/shortcut-list.tsx";
import { LocaleProvider } from "../locale/locale.tsx";
import { useLocale } from "../locale/use-locale.ts";
import { LiveRegion } from "../live-region/live-region.tsx";
import { SegmentedBar } from "../segmented-bar/segmented-bar.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { Sparkline } from "../sparkline/sparkline.tsx";
import { Stack } from "../stack/stack.tsx";
import { Stat } from "../stat/stat.tsx";
import { Table } from "../table/table.tsx";
import { Tabs } from "../tabs/tabs.tsx";
import { Text } from "../text/text.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { createUrlState } from "../url-state/url-state.ts";
import { ShortcutButton } from "./shortcut-button.tsx";
import { clearHash, hashUrl } from "@culmen/conformance/samples/hash-url";
import {
  channels,
  english,
  german,
  germanParts,
  home,
  metrics,
  products,
  ranges,
  shape,
  type Copy,
  type Load,
  type Metric,
  type Place,
  type Range,
} from "@culmen/conformance/samples/dashboard";

const edge = "clamp(1rem, 4vw, 2rem)";

function Dashboard(props: { initial?: Partial<Place>; load?: Load; empty?: boolean; copy?: Copy }) {
  const copy = untrack(() => props.copy ?? english);
  const { locale } = useLocale();
  const numbers = createMemo(() => {
    const tag = locale() ?? "en-US";
    return {
      whole: new Intl.NumberFormat(tag, { maximumFractionDigits: 0 }),
      money: new Intl.NumberFormat(tag, {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }),
      share: new Intl.NumberFormat(tag, { style: "percent", maximumFractionDigits: 1 }),
    };
  });
  const amount = (value: number, money: boolean) =>
    (money ? numbers().money : numbers().whole).format(value);
  const source = { source: hashUrl };
  const initial = untrack(() => ({ ...home, ...props.initial }));
  const [metricParam, setMetric] = createUrlState("metric", urlText(initial.metric), source);
  const [rangeParam, setRange] = createUrlState("range", urlText(initial.range), source);
  const [load, setLoad] = createSignal(() => props.load ?? "ready");
  const [help, setHelp] = createSignal(false);
  const [palette, setPalette] = createSignal(false);
  const [said, setSaid] = createSignal("");

  const go = (next: Partial<Place>) => {
    if (next.metric !== undefined) setMetric(next.metric);
    if (next.range !== undefined) setRange(next.range);
  };

  onCleanup(clearHash);

  const range = createMemo(() => ranges.find((entry) => entry.value === rangeParam()) ?? ranges[1]);
  const metric = createMemo(
    () => metrics.find((entry) => entry.value === metricParam()) ?? metrics[0],
  );
  const path = (entry: (typeof metrics)[number]) => {
    const weights = shape.slice(0, range().points);
    return (entry.change > 0 ? weights : weights.toReversed()).map((weight) =>
      Math.round((entry.total * range().scale * weight) / range().points),
    );
  };
  const series = createMemo(() =>
    path(metric()).map((value, index) => ({ period: `${index + 1}`, value })),
  );

  const refresh = () => {
    setLoad("ready");
    setSaid(copy.upToDate(copy.metrics[metric().value], copy.ranges[range().value]));
  };

  const pick = (value: Metric) => () => go({ metric: value });

  useShortcut("1", pick("revenue"), { description: copy.show.revenue });
  useShortcut("2", pick("orders"), { description: copy.show.orders });
  useShortcut("3", pick("refunds"), { description: copy.show.refunds });
  useShortcut("r", refresh, { description: copy.refreshFigures });
  useShortcut("?", () => setHelp(true), { description: copy.showShortcuts });

  const act = (value: string) => {
    if (value === "refresh") refresh();
    else if (value === "shortcuts") setHelp(true);
    else if (value.startsWith("range:")) go({ range: value.slice(6) as Range });
    else go({ metric: value as Metric });
  };

  return (
    <AppShell.Root>
      <div
        style={{
          "block-size": "100dvh",
          "box-sizing": "border-box",
          display: "grid",
          "grid-template-rows": "auto minmax(0, 1fr)",
          "grid-template-columns": "minmax(0, 1fr)",
          background: "var(--culmen-color-bg-canvas)",
          color: "var(--culmen-color-fg-default)",
          "font-family": "var(--culmen-font-family-text)",
        }}
      >
        <header style={{ padding: `1.5rem ${edge} 0.75rem` }}>
          <Stack direction="row" align="center" gap="3" wrap>
            <Stack gap="1" style={{ flex: "1 1 14rem" }}>
              <Heading level={1} size="xl">
                {copy.title}
              </Heading>
              <Text tone="muted">{copy.subtitle}</Text>
            </Stack>
            <ToggleGroup
              aria-label={copy.timeRange}
              value={[range().value]}
              deselectable={false}
              onValueChange={(value: string[]) => go({ range: (value[0] ?? "30d") as Range })}
            >
              <For each={ranges}>
                {(entry) => (
                  <Toggle variant="outline" value={entry.value}>
                    {copy.ranges[entry.value]}
                  </Toggle>
                )}
              </For>
            </ToggleGroup>
            <ShortcutButton keys="r" variant="outline" startIcon="refresh" onClick={refresh}>
              {copy.refresh}
            </ShortcutButton>
            <ShortcutButton
              keys="mod+k"
              variant="outline"
              startIcon="command"
              onClick={() => setPalette(true)}
            >
              {copy.commands}
            </ShortcutButton>
            <IconButton
              icon="help"
              aria-label={copy.shortcuts}
              aria-keyshortcuts="?"
              onClick={() => setHelp(true)}
            />
          </Stack>
        </header>
        <AppShell.Main style={{ padding: `0.75rem ${edge} 1.5rem`, overflow: "auto" }}>
          <Stack gap="6">
            <Show when={load() === "failed"}>
              <Alert.Root variant="danger">
                <Alert.Title>{copy.failedTitle}</Alert.Title>
                <Alert.Description>
                  <Stack gap="2" align="start">
                    {copy.failedBody}
                    <Button variant="outline" size="sm" startIcon="refresh" onClick={refresh}>
                      {copy.retry}
                    </Button>
                  </Stack>
                </Alert.Description>
              </Alert.Root>
            </Show>
            <Show when={load() === "loading"}>
              <Stack gap="6" role="status" aria-busy="true" aria-label={copy.loading}>
                <Grid style={{ "--culmen-grid-min": "14rem" }}>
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
                <Empty.Title level={2}>{copy.emptyTitle}</Empty.Title>
                <Empty.Description>{copy.emptyBody}</Empty.Description>
                <Empty.Actions>
                  <Button startIcon="add">{copy.addProduct}</Button>
                </Empty.Actions>
              </Empty.Root>
            </Show>
            <Show when={load() === "ready" && !props.empty}>
              <section aria-labelledby="figures-title">
                <Stack gap="3">
                  <Heading id="figures-title" level={2} size="md">
                    {copy.last(copy.ranges[range().value])}
                  </Heading>
                  <Grid style={{ "--culmen-grid-min": "14rem" }}>
                    <For each={metrics}>
                      {(entry) => (
                        <Card.Root>
                          <Card.Content>
                            <Stat.Root tone={entry.tone}>
                              <Stat.Label>{copy.metrics[entry.value]}</Stat.Label>
                              <Stat.Value>
                                {amount(entry.total * range().scale, entry.money)}
                              </Stat.Value>
                              <Stat.Change trend={entry.change > 0 ? "up" : "down"}>
                                {(entry.change > 0 ? copy.up : copy.down)(
                                  numbers().share.format(Math.abs(entry.change) / 100),
                                )}
                              </Stat.Change>
                              <Sparkline values={path(entry)} tone="neutral" area decorative />
                            </Stat.Root>
                          </Card.Content>
                        </Card.Root>
                      )}
                    </For>
                  </Grid>
                </Stack>
              </section>
              <Grid style={{ "--culmen-grid-min": "24rem" }}>
                <section aria-labelledby="trend-title">
                  <Stack gap="3">
                    <Heading id="trend-title" level={2} size="md">
                      {copy.trend}
                    </Heading>
                    <Tabs.Root
                      value={metric().value}
                      onValueChange={(value) => go({ metric: (value ?? "revenue") as Metric })}
                    >
                      <Tabs.List aria-label={copy.metric}>
                        <For each={metrics}>
                          {(entry, index) => (
                            <Tabs.Tab value={entry.value} aria-keyshortcuts={`${index() + 1}`}>
                              {copy.metrics[entry.value]}
                            </Tabs.Tab>
                          )}
                        </For>
                      </Tabs.List>
                      <For each={metrics}>
                        {(entry) => (
                          <Tabs.Panel value={entry.value}>
                            <Show when={metric().value === entry.value}>
                              <Chart
                                aria-label={copy.chartLabel(
                                  copy.metrics[entry.value],
                                  copy.ranges[range().value],
                                )}
                                kind="area"
                                data={series()}
                                x="period"
                                xLabel={copy.period}
                                series={[{ key: "value", label: copy.metrics[entry.value] }]}
                                format={(value) => amount(value, entry.money)}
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
                      {copy.topProducts}
                    </Heading>
                    <div
                      role="group"
                      aria-label={copy.topProducts}
                      tabindex="0"
                      style={{ "overflow-x": "auto" }}
                    >
                      <Table.Root>
                        <Table.Caption>{copy.byRevenue(copy.ranges[range().value])}</Table.Caption>
                        <Table.Head>
                          <Table.Row>
                            <Table.Header>{copy.product}</Table.Header>
                            <Table.Header align="end">{copy.metrics.orders}</Table.Header>
                            <Table.Header align="end">{copy.metrics.revenue}</Table.Header>
                            <Table.Header>{copy.trend}</Table.Header>
                          </Table.Row>
                        </Table.Head>
                        <Table.Body>
                          <For each={products}>
                            {(product) => (
                              <Table.Row>
                                <Table.Cell>{product.name}</Table.Cell>
                                <Table.Cell align="end">
                                  {amount(product.orders * range().scale, false)}
                                </Table.Cell>
                                <Table.Cell align="end">
                                  {amount(product.revenue * range().scale, true)}
                                </Table.Cell>
                                <Table.Cell>
                                  <Badge variant={product.trend === "up" ? "success" : "warning"}>
                                    {product.trend === "up" ? copy.rising : copy.falling}
                                  </Badge>
                                </Table.Cell>
                              </Table.Row>
                            )}
                          </For>
                        </Table.Body>
                      </Table.Root>
                    </div>
                    <Text size="sm">{copy.byChannel}</Text>
                    <SegmentedBar
                      aria-label={copy.byChannel}
                      format={{ style: "percent" }}
                      segments={channels.map((channel) => ({
                        label: copy.channels[channel.value],
                        value: channel.share,
                      }))}
                    />
                  </Stack>
                </section>
              </Grid>
            </Show>
          </Stack>
        </AppShell.Main>
        <LiveRegion>{said()}</LiveRegion>
        <CommandPalette
          shortcut="mod+k"
          open={palette()}
          onOpenChange={setPalette}
          onAction={act}
          items={[
            {
              type: "group",
              label: copy.actions,
              items: [
                { value: "refresh", label: copy.refreshFigures, shortcut: "r" },
                { value: "shortcuts", label: copy.showShortcuts, shortcut: "?" },
              ],
            },
            {
              type: "group",
              label: copy.metric,
              items: metrics.map((entry, index) => ({
                value: entry.value,
                label: copy.show[entry.value],
                shortcut: `${index + 1}`,
              })),
            },
            {
              type: "group",
              label: copy.timeRange,
              items: ranges.map((entry) => ({
                value: `range:${entry.value}`,
                label: copy.last(copy.ranges[entry.value]),
              })),
            },
          ]}
        />
        <Dialog.Root open={help()} onOpenChange={setHelp}>
          <Dialog.Content size="sm">
            <Dialog.Title>{copy.shortcuts}</Dialog.Title>
            <Dialog.Description>{copy.shortcutsNote}</Dialog.Description>
            <Dialog.Body>
              <Show when={help()}>
                <ShortcutList />
              </Show>
            </Dialog.Body>
            <Dialog.Actions>
              <Dialog.Close>{copy.done}</Dialog.Close>
            </Dialog.Actions>
          </Dialog.Content>
        </Dialog.Root>
      </div>
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Analytics dashboard",
  parameters: {
    screenshot: { width: 1280, height: 760 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const DashboardRevenue: Story = {
  parameters: { phoneHeight: 896 },
  render: () => <Dashboard />,
};

export const DashboardOrdersQuarter: Story = {
  render: () => <Dashboard initial={{ metric: "orders", range: "90d" }} />,
};

export const DashboardLoading: Story = { render: () => <Dashboard load="loading" /> };

export const DashboardLoadFailed: Story = { render: () => <Dashboard load="failed" /> };

export const DashboardNoSales: Story = { render: () => <Dashboard empty /> };

export const DashboardGerman: Story = {
  render: () => (
    <LocaleProvider locale="de-DE" messages={germanParts}>
      <div lang="de">
        <Dashboard copy={german} />
      </div>
    </LocaleProvider>
  ),
};
