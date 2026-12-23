import "@culmen/css/app-shell.css";
import "@culmen/css/button.css";
import "@culmen/css/chart.css";
import "@culmen/css/dashboard-grid.css";
import "@culmen/css/heading.css";
import "@culmen/css/live-region.css";
import "@culmen/css/menu.css";
import "@culmen/css/stack.css";
import "@culmen/css/stat.css";
import "@culmen/css/table.css";
import "@culmen/css/text.css";
import "@culmen/css/toast.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import {
  chartIcon,
  chartLineIcon,
  chartPieIcon,
  editIcon,
  metricIcon,
  tableIcon,
} from "@culmen/icons";
import { findTilePlace } from "@culmen/core/engines/dashboard";
import { createMemo, createSignal, For, Match, Show, Switch, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppShell } from "../app-shell/app-shell.tsx";
import { Button } from "../button/button.tsx";
import { Chart } from "../chart/chart.tsx";
import {
  DashboardGrid,
  type DashboardChangeDetails,
  type DashboardTile,
} from "../dashboard-grid/dashboard-grid.tsx";
import { Heading } from "../heading/heading.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { Menu } from "../menu/menu.tsx";
import { Stack } from "../stack/stack.tsx";
import { Stat } from "../stat/stat.tsx";
import { Table } from "../table/table.tsx";
import { Text } from "../text/text.tsx";
import { createToaster, Toaster, undoAction } from "../toast/toast.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";

const views = {
  figure: { label: "Figure", icon: metricIcon, width: 3, height: 2, minWidth: 2, minHeight: 2 },
  line: {
    label: "Line chart",
    icon: chartLineIcon,
    width: 6,
    height: 5,
    minWidth: 3,
    minHeight: 4,
  },
  bar: { label: "Bar chart", icon: chartIcon, width: 6, height: 5, minWidth: 3, minHeight: 4 },
  donut: {
    label: "Donut chart",
    icon: chartPieIcon,
    width: 4,
    height: 5,
    minWidth: 3,
    minHeight: 4,
  },
  table: { label: "Table", icon: tableIcon, width: 4, height: 5, minWidth: 3, minHeight: 3 },
} as const;

type View = keyof typeof views;

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const metrics = {
  revenue: { label: "Revenue", perDay: 1608, format: usd, change: "12% more than before" },
  orders: { label: "Orders", perDay: 43, format: whole, change: "8% more than before" },
  visitors: { label: "Visitors", perDay: 1290, format: whole, change: "5% more than before" },
} as const;

type Metric = keyof typeof metrics;

interface Tile extends DashboardTile {
  metric: Metric;
  view: View;
}

const channels = [
  { channel: "Search", share: 0.46 },
  { channel: "Email", share: 0.31 },
  { channel: "Social", share: 0.23 },
];

const shape = [0.8, 0.94, 0.88, 1.02, 0.97, 1.12, 1.27];

const ranges = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

const titles: Record<View, (label: string) => string> = {
  figure: (label) => label,
  line: (label) => `${label} over time`,
  bar: (label) => `${label} over time`,
  donut: (label) => `${label} by channel`,
  table: (label) => `${label} by channel`,
};

const tileOf = (metric: Metric, view: View, x: number, y: number, size = {}): Tile => {
  const { label: _label, icon: _icon, ...sizes } = views[view];
  return {
    id: `${metric}-${view}`,
    label: titles[view](metrics[metric].label),
    metric,
    view,
    x,
    y,
    ...sizes,
    ...size,
  };
};

const saved: readonly Tile[] = [
  tileOf("revenue", "figure", 0, 0, { width: 4 }),
  tileOf("orders", "figure", 4, 0, { width: 4 }),
  tileOf("visitors", "figure", 8, 0, { width: 4 }),
  tileOf("revenue", "line", 0, 2, { width: 8 }),
  tileOf("orders", "donut", 8, 2),
];

function TileContent(props: { tile: Tile; days: number }) {
  const metric = createMemo(() => metrics[props.tile.metric]);
  const total = createMemo(() => metric().perDay * props.days);
  const show = (value: number) => metric().format.format(value);
  const series = () => [{ key: "value", label: metric().label }];
  const overTime = createMemo(() =>
    shape.map((weight, index) => ({
      period: `${index + 1}`,
      value: Math.round((total() * weight) / shape.length),
    })),
  );
  const byChannel = createMemo(() =>
    channels.map(({ channel, share }) => ({ channel, value: Math.round(total() * share) })),
  );
  return (
    <Switch>
      <Match when={props.tile.view === "figure"}>
        <Stat.Root tone="positive">
          <Stat.Value>{show(total())}</Stat.Value>
          <Stat.Change trend="up">{metric().change}</Stat.Change>
        </Stat.Root>
      </Match>
      <Match when={props.tile.view === "table"}>
        <Table.Root>
          <Table.Head>
            <Table.Row>
              <Table.Header>Channel</Table.Header>
              <Table.Header align="end">{metric().label}</Table.Header>
            </Table.Row>
          </Table.Head>
          <Table.Body>
            <For each={byChannel()} keyed={false}>
              {(row) => (
                <Table.Row>
                  <Table.Cell>{row().channel}</Table.Cell>
                  <Table.Cell align="end">{show(row().value)}</Table.Cell>
                </Table.Row>
              )}
            </For>
          </Table.Body>
        </Table.Root>
      </Match>
      <Match when={props.tile.view === "donut"}>
        <Chart
          aria-label={props.tile.label}
          kind="donut"
          data={byChannel()}
          x="channel"
          series={series()}
          format={show}
        />
      </Match>
      <Match when={props.tile.view === "line" || props.tile.view === "bar"}>
        <Chart
          aria-label={props.tile.label}
          kind={props.tile.view === "line" ? "line" : "bar"}
          data={overTime()}
          x="period"
          xLabel="Period"
          series={series()}
          format={show}
        />
      </Match>
    </Switch>
  );
}

function DashboardBuilder(props: { editing?: boolean }) {
  const [layout, setLayout] = createSignal(saved);
  const [draft, setDraft] = createSignal<readonly Tile[] | null>(
    untrack(() => (props.editing ? saved : null)),
  );
  const [days, setDays] = createSignal("30");
  const [said, setSaid] = createSignal("");
  const toaster = createToaster();
  let page!: HTMLElement;
  let count = 0;

  const tiles = createMemo(() => draft() ?? layout());
  const isEditing = createMemo(() => draft() !== null);

  const focusOn = (selector: string) =>
    requestAnimationFrame(() => page.querySelector<HTMLElement>(selector)?.focus());

  const finish = (next: readonly Tile[], message: string) => {
    for (const { id } of toaster.toasts()) toaster.dismiss(id);
    setLayout(next);
    setDraft(null);
    setSaid(message);
    focusOn("[data-edit]");
  };

  const add = (metric: Metric, view: View) => {
    count += 1;
    const tile = { ...tileOf(metric, view, 0, 0), id: `${metric}-${view}-${count}` };
    setDraft([...tiles(), { ...tile, ...findTilePlace(tiles(), 12, tile) }]);
    setSaid(`Added ${tile.label}, ${views[view].label.toLowerCase()}`);
    requestAnimationFrame(() => {
      const added = page.querySelector<HTMLElement>(`[data-tile="${tile.id}"]`);
      added?.querySelector<HTMLElement>("button")?.focus();
      added?.scrollIntoView({ block: "nearest" });
    });
  };

  const change = (next: readonly Tile[], { change: made }: DashboardChangeDetails<Tile>) => {
    setDraft(next);
    const removed = made.before.find(({ id }) => id === made.tile);
    if (made.type !== "remove" || !removed) return;
    toaster.info(`${removed.label} removed`, {
      action: undoAction({
        label: "Undo",
        onAction: () => {
          setDraft((now) => (now === next ? made.before : [removed, ...(now ?? [])]));
          focusOn(`[data-tile="${removed.id}"] button`);
        },
      }),
    });
  };

  return (
    <AppShell.Root>
      <div
        ref={(element) => (page = element)}
        style={{
          "inline-size": "min(78rem, 100%)",
          "box-sizing": "border-box",
          padding: "var(--culmen-space-4)",
        }}
      >
        <AppShell.Main>
          <Stack gap="4">
            <Stack as="header" direction="row" align="center" justify="between" gap="4" wrap>
              <Stack gap="1">
                <Heading level={1} size="xl">
                  Shop
                </Heading>
                <Text tone="muted">
                  {isEditing()
                    ? "Drag a tile, or use its menu, to arrange the page."
                    : "How the shop is doing."}
                </Text>
              </Stack>
              <Stack direction="row" gap="2" align="center" wrap>
                <Show
                  when={isEditing()}
                  fallback={
                    <>
                      <ToggleGroup
                        aria-label="Time range"
                        value={[days()]}
                        deselectable={false}
                        onValueChange={(value: string[]) => setDays(value[0] ?? "30")}
                      >
                        <For each={ranges}>
                          {(range) => (
                            <Toggle variant="outline" value={range.value}>
                              {range.label}
                            </Toggle>
                          )}
                        </For>
                      </ToggleGroup>
                      <Button
                        data-edit=""
                        variant="outline"
                        startIcon={editIcon}
                        onClick={() => {
                          setSaid("");
                          setDraft(layout());
                          focusOn("[data-add]");
                        }}
                      >
                        Edit
                      </Button>
                    </>
                  }
                >
                  <Menu.Root>
                    <Menu.Trigger data-add="" variant="outline">
                      Add a tile
                    </Menu.Trigger>
                    <Menu.Content align="end">
                      <For each={Object.keys(metrics) as Metric[]}>
                        {(metric) => (
                          <Menu.Sub>
                            <Menu.SubTrigger>{metrics[metric].label}</Menu.SubTrigger>
                            <Menu.SubContent>
                              <For each={Object.keys(views) as View[]}>
                                {(view) => (
                                  <Menu.Item
                                    icon={views[view].icon}
                                    onSelect={() => add(metric, view)}
                                  >
                                    {views[view].label}
                                  </Menu.Item>
                                )}
                              </For>
                            </Menu.SubContent>
                          </Menu.Sub>
                        )}
                      </For>
                    </Menu.Content>
                  </Menu.Root>
                  <Button variant="ghost" onClick={() => finish(layout(), "Changes discarded")}>
                    Discard
                  </Button>
                  <Button onClick={() => finish(tiles(), "Dashboard saved")}>Save</Button>
                </Show>
              </Stack>
            </Stack>
            <DashboardGrid
              aria-label="Shop figures"
              headingLevel={2}
              readOnly={!isEditing()}
              tiles={tiles()}
              onTilesChange={change}
            >
              {(tile) => <TileContent tile={tile} days={Number(days())} />}
            </DashboardGrid>
          </Stack>
        </AppShell.Main>
        <LiveRegion>{said()}</LiveRegion>
        <Toaster toaster={toaster} side="bottom" align="end" />
      </div>
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Dashboard builder",
  parameters: {
    screenshot: { width: 1280, height: 720 },
    layout: "fullscreen",
    docs: { story: { height: "46rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const DashboardView: Story = { render: () => <DashboardBuilder /> };

export const DashboardEditing: Story = {
  parameters: { phoneHeight: 1500 },
  render: () => <DashboardBuilder editing />,
};
