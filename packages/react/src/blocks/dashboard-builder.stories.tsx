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
  channels,
  metrics,
  ranges,
  saved,
  shape,
  tileOf,
  views,
  type Metric,
  type Tile,
  type View,
} from "@culmen/conformance/samples/dashboard-builder";
import {
  findTilePlace,
  returnTile,
  type DashboardChangeDetails,
} from "@culmen/core/engines/dashboard";
import { editIcon } from "@culmen/icons";
import { memo, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppShell } from "../app-shell/index.ts";
import { Button } from "../button/button.tsx";
import { Chart } from "../chart/chart.tsx";
import { DashboardGrid } from "../dashboard-grid/dashboard-grid.tsx";
import { Heading } from "../heading/heading.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { Menu } from "../menu/index.ts";
import { Stack } from "../stack/stack.tsx";
import { Stat } from "../stat/index.ts";
import { Table } from "../table/index.ts";
import { Text } from "../text/text.tsx";
import { createToaster, Toaster, undoAction } from "../toast/index.ts";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { createScreenStore, useScreen } from "./screen-store.ts";

interface BuilderState {
  layout: readonly Tile[];
  draft: readonly Tile[] | null;
  days: string;
  said: string;
}

const createBuilder = (isEditing: boolean) => {
  const { get, set, subscribe } = createScreenStore<BuilderState>({
    layout: saved,
    draft: isEditing ? saved : null,
    days: "30",
    said: "",
  });
  const toaster = createToaster();
  let page: HTMLElement | null = null;
  let count = 0;

  const tiles = () => get().draft ?? get().layout;

  const focusOn = (selector: string) =>
    requestAnimationFrame(() => page?.querySelector<HTMLElement>(selector)?.focus());

  const finish = (layout: readonly Tile[], said: string) => {
    for (const { id } of toaster.toasts()) toaster.dismiss(id);
    set({ layout, draft: null, said });
    focusOn("[data-edit]");
  };

  return {
    toaster,
    get,
    subscribe,
    tiles,
    attach: (element: HTMLElement | null) => {
      page = element;
    },
    isEditing: () => get().draft !== null,
    setDays: ([days = "30"]: readonly string[]) => set({ days }),
    edit: () => {
      set({ said: "", draft: get().layout });
      focusOn("[data-add]");
    },
    discard: () => finish(get().layout, "Changes discarded"),
    save: () => finish(tiles(), "Dashboard saved"),
    add: (metric: Metric, view: View) => {
      count += 1;
      const tile = { ...tileOf(metric, view, 0, 0), id: `${metric}-${view}-${count}` };
      set({
        draft: [...tiles(), { ...tile, ...findTilePlace(tiles(), 12, tile) }],
        said: `Added ${tile.label}, ${views[view].label.toLowerCase()}`,
      });
      requestAnimationFrame(() => {
        const added = page?.querySelector<HTMLElement>(`[data-tile="${tile.id}"]`);
        added?.querySelector<HTMLElement>("button")?.focus();
        added?.scrollIntoView({ block: "nearest" });
      });
    },
    change: (next: readonly Tile[], { change: made }: DashboardChangeDetails<Tile>) => {
      set({ draft: next });
      const removed = made.before.find(({ id }) => id === made.tile);
      if (made.type !== "remove" || !removed) return;
      toaster.info(`${removed.label} removed`, {
        action: undoAction({
          label: "Undo",
          onAction: () => {
            const { draft } = get();
            set({ draft: returnTile(draft ?? next, 12, made) });
            focusOn(`[data-tile="${removed.id}"] button`);
          },
        }),
      });
    },
  };
};

interface BuilderProps {
  builder: ReturnType<typeof createBuilder>;
}

interface TileContentProps extends BuilderProps {
  label: string;
  metric: Metric;
  view: View;
}

const TileContent = memo(function TileContent({ builder, label, metric, view }: TileContentProps) {
  const days = useScreen(builder, () => Number(builder.get().days));
  const { label: name, perDay, format, change } = metrics[metric];
  const total = perDay * days;
  const show = (value: number) => format.format(value);
  const byChannel = channels.map(({ channel, share }) => ({
    channel,
    value: Math.round(total * share),
  }));
  const overTime = shape.map((weight, index) => ({
    period: `${index + 1}`,
    value: Math.round((total * weight) / shape.length),
  }));
  const series = [{ key: "value", label: name }];
  if (view === "figure")
    return (
      <Stat.Root tone="positive">
        <Stat.Value>{show(total)}</Stat.Value>
        <Stat.Change trend="up">{change}</Stat.Change>
      </Stat.Root>
    );
  if (view === "table")
    return (
      <Table.Root>
        <Table.Head>
          <Table.Row>
            <Table.Header>Channel</Table.Header>
            <Table.Header align="end">{name}</Table.Header>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          <>
            {byChannel.map(({ channel, value }) => (
              <Table.Row key={channel}>
                <Table.Cell>{channel}</Table.Cell>
                <Table.Cell align="end">{show(value)}</Table.Cell>
              </Table.Row>
            ))}
          </>
        </Table.Body>
      </Table.Root>
    );
  if (view === "donut")
    return (
      <Chart
        aria-label={label}
        kind="donut"
        data={byChannel}
        x="channel"
        series={series}
        format={show}
      />
    );
  return (
    <Chart
      aria-label={label}
      kind={view}
      data={overTime}
      x="period"
      xLabel="Period"
      series={series}
      format={show}
    />
  );
});

function Advice({ builder }: BuilderProps) {
  const isEditing = useScreen(builder, builder.isEditing);
  return (
    <Text tone="muted">
      {isEditing ? "Drag a tile, or use its menu, to arrange the page." : "How the shop is doing."}
    </Text>
  );
}

function TimeRange({ builder }: BuilderProps) {
  const days = useScreen(builder, () => builder.get().days);
  return (
    <ToggleGroup
      aria-label="Time range"
      value={[days]}
      deselectable={false}
      onValueChange={builder.setDays}
    >
      <>
        {ranges.map(({ value, label }) => (
          <Toggle key={value} variant="outline" value={value}>
            {label}
          </Toggle>
        ))}
      </>
    </ToggleGroup>
  );
}

function AddMenu({ builder }: BuilderProps) {
  return (
    <Menu.Root>
      <Menu.Trigger data-add="" variant="outline">
        Add a tile
      </Menu.Trigger>
      <Menu.Content align="end">
        <>
          {(Object.keys(metrics) as Metric[]).map((metric) => (
            <Menu.Sub key={metric}>
              <Menu.SubTrigger>{metrics[metric].label}</Menu.SubTrigger>
              <Menu.SubContent>
                <>
                  {(Object.keys(views) as View[]).map((view) => (
                    <Menu.Item
                      key={view}
                      icon={views[view].icon}
                      onSelect={() => builder.add(metric, view)}
                    >
                      {views[view].label}
                    </Menu.Item>
                  ))}
                </>
              </Menu.SubContent>
            </Menu.Sub>
          ))}
        </>
      </Menu.Content>
    </Menu.Root>
  );
}

function Actions({ builder }: BuilderProps) {
  return useScreen(builder, builder.isEditing) ? (
    <>
      <AddMenu builder={builder} />
      <Button variant="ghost" onClick={builder.discard}>
        Discard
      </Button>
      <Button onClick={builder.save}>Save</Button>
    </>
  ) : (
    <>
      <TimeRange builder={builder} />
      <Button data-edit="" variant="outline" startIcon={editIcon} onClick={builder.edit}>
        Edit
      </Button>
    </>
  );
}

function Figures({ builder }: BuilderProps) {
  const [contentOf] = useState(() => ({ label, metric, view }: Tile) => (
    <TileContent builder={builder} label={label} metric={metric} view={view} />
  ));
  return (
    <DashboardGrid
      aria-label="Shop figures"
      headingLevel={2}
      readOnly={!useScreen(builder, builder.isEditing)}
      tiles={useScreen(builder, builder.tiles)}
      onTilesChange={builder.change}
    >
      {contentOf}
    </DashboardGrid>
  );
}

function Said({ builder }: BuilderProps) {
  return <LiveRegion>{useScreen(builder, () => builder.get().said)}</LiveRegion>;
}

function DashboardBuilder({ editing = false }: { editing?: boolean }) {
  const [builder] = useState(() => createBuilder(editing));
  return (
    <AppShell.Root>
      <div
        ref={builder.attach}
        style={{
          inlineSize: "min(78rem, 100%)",
          boxSizing: "border-box",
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
                <Advice builder={builder} />
              </Stack>
              <Stack direction="row" gap="2" align="center" wrap>
                <Actions builder={builder} />
              </Stack>
            </Stack>
            <Figures builder={builder} />
          </Stack>
        </AppShell.Main>
        <Said builder={builder} />
        <Toaster toaster={builder.toaster} side="bottom" align="end" />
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
