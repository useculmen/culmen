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
import type { CommandPaletteData } from "@culmen/core";
import { urlText } from "@culmen/core/url-state";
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
import { clearHash } from "@culmen/conformance/samples/hash-url";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { memo, useEffect, useState, type CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Alert } from "../alert/index.ts";
import { AppShell } from "../app-shell/index.ts";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { Card } from "../card/index.ts";
import { Chart } from "../chart/chart.tsx";
import { CommandPalette } from "../command-palette/command-palette.tsx";
import { Dialog } from "../dialog/index.ts";
import { Empty } from "../empty/index.ts";
import { Grid } from "../grid/grid.tsx";
import { Heading } from "../heading/heading.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { LocaleProvider, useLocale } from "../locale/index.ts";
import { SegmentedBar } from "../segmented-bar/segmented-bar.tsx";
import { ShortcutList } from "../shortcut-list/shortcut-list.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { Sparkline } from "../sparkline/sparkline.tsx";
import { Stack } from "../stack/stack.tsx";
import { Stat } from "../stat/index.ts";
import { Table } from "../table/index.ts";
import { Tabs } from "../tabs/index.ts";
import { Text } from "../text/text.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { createHashStore } from "./hash-store.ts";
import { cached, useScreen } from "./screen-store.ts";
import { ShortcutButton } from "./shortcut-button.tsx";

const edge = "clamp(1rem, 4vw, 2rem)";

const tiles = { "--culmen-grid-min": "14rem" } as CSSProperties;

const halves = { "--culmen-grid-min": "24rem" } as CSSProperties;

type MetricEntry = (typeof metrics)[number];

type RangeEntry = (typeof ranges)[number];

const path = ({ change, total }: MetricEntry, { points, scale }: RangeEntry) => {
  const weights = shape.slice(0, points);
  return (change > 0 ? weights : weights.toReversed()).map((weight) =>
    Math.round((total * scale * weight) / points),
  );
};

const commandsIn = (copy: Copy): CommandPaletteData => [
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
    items: metrics.map(({ value }, index) => ({
      value,
      label: copy.show[value],
      shortcut: `${index + 1}`,
    })),
  },
  {
    type: "group",
    label: copy.timeRange,
    items: ranges.map(({ value }) => ({
      value: `range:${value}`,
      label: copy.last(copy.ranges[value]),
    })),
  },
];

const createDashboard = (initial: Partial<Place>, load: Load, copy: Copy) => {
  const store = createHashStore({ load, help: false, palette: false, said: "" });
  const { set } = store;
  const start = { ...home, ...initial };
  const metricParam = store.param("metric", urlText(start.metric));
  const rangeParam = store.param("range", urlText(start.range));
  const metric = () => metrics.find((entry) => entry.value === metricParam.read()) ?? metrics[0];
  const range = () => ranges.find((entry) => entry.value === rangeParam.read()) ?? ranges[1];
  const showMetric = (next: Metric) => metricParam.write(next);
  const showRange = (next: Range) => rangeParam.write(next);
  const refresh = () =>
    set({
      load: "ready",
      said: copy.upToDate(copy.metrics[metric().value], copy.ranges[range().value]),
    });
  return {
    ...store,
    copy,
    commands: commandsIn(copy),
    metric,
    range,
    showMetric,
    showRange,
    refresh,
    act: (value: string) => {
      if (value === "refresh") refresh();
      else if (value === "shortcuts") set({ help: true });
      else if (value.startsWith("range:")) showRange(value.slice(6) as Range);
      else showMetric(value as Metric);
    },
  };
};

interface DashboardPart {
  dashboard: ReturnType<typeof createDashboard>;
}

const formatsFor = cached((tag: string) => {
  const whole = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
  const money = new Intl.NumberFormat(tag, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const share = new Intl.NumberFormat(tag, { style: "percent", maximumFractionDigits: 1 });
  return {
    amount: (value: number, isMoney: boolean) => (isMoney ? money : whole).format(value),
    share: (value: number) => share.format(value),
  };
});

const useFormats = () => formatsFor(useLocale().locale ?? "en-US");

function Shortcuts({ dashboard }: DashboardPart) {
  const { copy, showMetric } = dashboard;
  useShortcut("1", () => showMetric("revenue"), { description: copy.show.revenue });
  useShortcut("2", () => showMetric("orders"), { description: copy.show.orders });
  useShortcut("3", () => showMetric("refunds"), { description: copy.show.refunds });
  useShortcut("r", dashboard.refresh, { description: copy.refreshFigures });
  useShortcut("?", () => dashboard.set({ help: true }), { description: copy.showShortcuts });
  return null;
}

function RangeSwitch({ dashboard }: DashboardPart) {
  const { copy } = dashboard;
  const range = useScreen(dashboard, dashboard.range);
  return (
    <ToggleGroup
      aria-label={copy.timeRange}
      value={[range.value]}
      deselectable={false}
      onValueChange={([next]) => dashboard.showRange((next ?? "30d") as Range)}
    >
      <>
        {ranges.map((entry) => (
          <Toggle key={entry.value} variant="outline" value={entry.value}>
            {copy.ranges[entry.value]}
          </Toggle>
        ))}
      </>
    </ToggleGroup>
  );
}

function FiguresFailed({ dashboard: { copy, refresh } }: DashboardPart) {
  return (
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
  );
}

function FiguresLoading({ label }: { label: string }) {
  return (
    <Stack gap="6" role="status" aria-busy="true" aria-label={label}>
      <Grid style={tiles}>
        <>
          {metrics.map(({ value }) => (
            <Card.Root key={value}>
              <Card.Content>
                <Stack gap="3">
                  <Skeleton shape="text" style={{ inlineSize: "40%" }} />
                  <Skeleton style={{ blockSize: "2rem", inlineSize: "60%" }} />
                </Stack>
              </Card.Content>
            </Card.Root>
          ))}
        </>
      </Grid>
      <Skeleton style={{ blockSize: "18rem" }} />
    </Stack>
  );
}

function NoSales({ copy }: { copy: Copy }) {
  return (
    <Empty.Root>
      <Empty.Title level={2}>{copy.emptyTitle}</Empty.Title>
      <Empty.Description>{copy.emptyBody}</Empty.Description>
      <Empty.Actions>
        <Button startIcon="add">{copy.addProduct}</Button>
      </Empty.Actions>
    </Empty.Root>
  );
}

interface TileProps {
  copy: Copy;
  entry: MetricEntry;
  range: RangeEntry;
}

function Tile({ copy, entry, range }: TileProps) {
  const { amount, share } = useFormats();
  const isUp = entry.change > 0;
  return (
    <Card.Root>
      <Card.Content>
        <Stat.Root tone={entry.tone}>
          <Stat.Label>{copy.metrics[entry.value]}</Stat.Label>
          <Stat.Value>{amount(entry.total * range.scale, entry.money)}</Stat.Value>
          <Stat.Change trend={isUp ? "up" : "down"}>
            {(isUp ? copy.up : copy.down)(share(Math.abs(entry.change) / 100))}
          </Stat.Change>
          <Sparkline values={path(entry, range)} tone="neutral" area decorative />
        </Stat.Root>
      </Card.Content>
    </Card.Root>
  );
}

function Tiles({ dashboard }: DashboardPart) {
  const { copy } = dashboard;
  const range = useScreen(dashboard, dashboard.range);
  return (
    <section aria-labelledby="figures-title">
      <Stack gap="3">
        <Heading id="figures-title" level={2} size="md">
          {copy.last(copy.ranges[range.value])}
        </Heading>
        <Grid style={tiles}>
          <>
            {metrics.map((entry) => (
              <Tile key={entry.value} copy={copy} entry={entry} range={range} />
            ))}
          </>
        </Grid>
      </Stack>
    </section>
  );
}

function MetricChart({ copy, entry, range }: TileProps) {
  const { amount } = useFormats();
  const label = copy.metrics[entry.value];
  return (
    <Chart
      aria-label={copy.chartLabel(label, copy.ranges[range.value])}
      kind="area"
      data={path(entry, range).map((value, index) => ({ period: `${index + 1}`, value }))}
      x="period"
      xLabel={copy.period}
      series={[{ key: "value", label }]}
      format={(value) => amount(value, entry.money)}
    />
  );
}

function Trend({ dashboard }: DashboardPart) {
  const { copy } = dashboard;
  const metric = useScreen(dashboard, dashboard.metric);
  const range = useScreen(dashboard, dashboard.range);
  return (
    <section aria-labelledby="trend-title">
      <Stack gap="3">
        <Heading id="trend-title" level={2} size="md">
          {copy.trend}
        </Heading>
        <Tabs.Root
          value={metric.value}
          onValueChange={(value) => dashboard.showMetric((value ?? "revenue") as Metric)}
        >
          <Tabs.List aria-label={copy.metric}>
            {metrics.map((entry, index) => (
              <Tabs.Tab key={entry.value} value={entry.value} aria-keyshortcuts={`${index + 1}`}>
                {copy.metrics[entry.value]}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          <>
            {metrics.map((entry) => (
              <Tabs.Panel key={entry.value} value={entry.value}>
                {metric === entry && <MetricChart copy={copy} entry={entry} range={range} />}
              </Tabs.Panel>
            ))}
          </>
        </Tabs.Root>
      </Stack>
    </section>
  );
}

interface ProductRowProps {
  copy: Copy;
  product: (typeof products)[number];
  scale: number;
}

const ProductRow = memo(function ProductRow({ copy, product, scale }: ProductRowProps) {
  const { amount } = useFormats();
  const isUp = product.trend === "up";
  return (
    <Table.Row>
      <Table.Cell>{product.name}</Table.Cell>
      <Table.Cell align="end">{amount(product.orders * scale, false)}</Table.Cell>
      <Table.Cell align="end">{amount(product.revenue * scale, true)}</Table.Cell>
      <Table.Cell>
        <Badge variant={isUp ? "success" : "warning"}>{isUp ? copy.rising : copy.falling}</Badge>
      </Table.Cell>
    </Table.Row>
  );
});

function Products({ dashboard }: DashboardPart) {
  const { copy } = dashboard;
  const range = useScreen(dashboard, dashboard.range);
  return (
    <div role="group" aria-label={copy.topProducts} tabIndex={0} style={{ overflowX: "auto" }}>
      <Table.Root>
        <Table.Caption>{copy.byRevenue(copy.ranges[range.value])}</Table.Caption>
        <Table.Head>
          <Table.Row>
            <Table.Header>{copy.product}</Table.Header>
            <Table.Header align="end">{copy.metrics.orders}</Table.Header>
            <Table.Header align="end">{copy.metrics.revenue}</Table.Header>
            <Table.Header>{copy.trend}</Table.Header>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {products.map((product) => (
            <ProductRow key={product.name} copy={copy} product={product} scale={range.scale} />
          ))}
        </Table.Body>
      </Table.Root>
    </div>
  );
}

function Sales({ dashboard }: DashboardPart) {
  const { copy } = dashboard;
  return (
    <section aria-labelledby="products-title">
      <Stack gap="3">
        <Heading id="products-title" level={2} size="md">
          {copy.topProducts}
        </Heading>
        <Products dashboard={dashboard} />
        <Text size="sm">{copy.byChannel}</Text>
        <SegmentedBar
          aria-label={copy.byChannel}
          format={{ style: "percent" }}
          segments={channels.map(({ value, share }) => ({
            label: copy.channels[value],
            value: share,
          }))}
        />
      </Stack>
    </section>
  );
}

function Figures({ dashboard, empty }: DashboardPart & { empty: boolean }) {
  const load = useScreen(dashboard, () => dashboard.get().load);
  if (load === "failed") return <FiguresFailed dashboard={dashboard} />;
  if (load === "loading") return <FiguresLoading label={dashboard.copy.loading} />;
  if (empty) return <NoSales copy={dashboard.copy} />;
  return (
    <>
      <Tiles dashboard={dashboard} />
      <Grid style={halves}>
        <Trend dashboard={dashboard} />
        <Sales dashboard={dashboard} />
      </Grid>
    </>
  );
}

function Announcement({ dashboard }: DashboardPart) {
  return <LiveRegion>{useScreen(dashboard, () => dashboard.get().said)}</LiveRegion>;
}

function Commands({ dashboard }: DashboardPart) {
  const open = useScreen(dashboard, () => dashboard.get().palette);
  return (
    <CommandPalette
      shortcut="mod+k"
      open={open}
      onOpenChange={(palette) => dashboard.set({ palette })}
      onAction={dashboard.act}
      items={dashboard.commands}
    />
  );
}

function Help({ dashboard }: DashboardPart) {
  const { copy } = dashboard;
  const open = useScreen(dashboard, () => dashboard.get().help);
  return (
    <Dialog.Root open={open} onOpenChange={(help) => dashboard.set({ help })}>
      <Dialog.Content size="sm">
        <Dialog.Title>{copy.shortcuts}</Dialog.Title>
        <Dialog.Description>{copy.shortcutsNote}</Dialog.Description>
        <Dialog.Body>{open && <ShortcutList />}</Dialog.Body>
        <Dialog.Actions>
          <Dialog.Close>{copy.done}</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.Root>
  );
}

interface DashboardProps {
  initial?: Partial<Place>;
  load?: Load;
  empty?: boolean;
  copy?: Copy;
}

function Dashboard({
  initial = {},
  load = "ready",
  empty = false,
  copy = english,
}: DashboardProps) {
  const [dashboard] = useState(() => createDashboard(initial, load, copy));
  useEffect(() => clearHash, []);

  return (
    <AppShell.Root>
      <Shortcuts dashboard={dashboard} />
      <div
        style={{
          blockSize: "100dvh",
          boxSizing: "border-box",
          display: "grid",
          gridTemplateRows: "auto minmax(0, 1fr)",
          gridTemplateColumns: "minmax(0, 1fr)",
          background: "var(--culmen-color-bg-canvas)",
          color: "var(--culmen-color-fg-default)",
          fontFamily: "var(--culmen-font-family-text)",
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
            <RangeSwitch dashboard={dashboard} />
            <ShortcutButton
              keys="r"
              variant="outline"
              startIcon="refresh"
              onClick={dashboard.refresh}
            >
              {copy.refresh}
            </ShortcutButton>
            <ShortcutButton
              keys="mod+k"
              variant="outline"
              startIcon="command"
              onClick={() => dashboard.set({ palette: true })}
            >
              {copy.commands}
            </ShortcutButton>
            <IconButton
              icon="help"
              aria-label={copy.shortcuts}
              aria-keyshortcuts="?"
              onClick={() => dashboard.set({ help: true })}
            />
          </Stack>
        </header>
        <AppShell.Main style={{ padding: `0.75rem ${edge} 1.5rem`, overflow: "auto" }}>
          <Stack gap="6">
            <Figures dashboard={dashboard} empty={empty} />
          </Stack>
        </AppShell.Main>
        <Announcement dashboard={dashboard} />
        <Commands dashboard={dashboard} />
        <Help dashboard={dashboard} />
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
