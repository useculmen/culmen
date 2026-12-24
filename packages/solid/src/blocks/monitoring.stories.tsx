import "@culmen/css/alert.css";
import "@culmen/css/app-shell.css";
import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/chart.css";
import "@culmen/css/data-table.css";
import "@culmen/css/empty.css";
import "@culmen/css/grid.css";
import "@culmen/css/heading.css";
import "@culmen/css/icon.css";
import "@culmen/css/link.css";
import "@culmen/css/live-region.css";
import "@culmen/css/scene.css";
import "@culmen/css/skeleton.css";
import "@culmen/css/sparkline.css";
import "@culmen/css/stack.css";
import "@culmen/css/stat.css";
import "@culmen/css/text.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import { clearHash, hashLink, hashUrl } from "@culmen/conformance/samples/hash-url";
import {
  calm,
  checkedAt,
  everyService,
  failedRows,
  failedText,
  findService,
  healthVariants,
  healthWords,
  incident,
  limits,
  ranges,
  requestsPath,
  requestsText,
  responseRows,
  responseText,
  summaryOf,
  type Load,
  type Range,
  type Reading,
  type Service,
  type ServiceAlert,
} from "@culmen/conformance/samples/monitoring";
import { urlText } from "@culmen/core/url-state";
import { allDoneScene } from "@culmen/icons/scenes";
import { createMemo, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Alert } from "../alert/alert.tsx";
import { AppShell } from "../app-shell/app-shell.tsx";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { Card } from "../card/card.tsx";
import { Chart } from "../chart/chart.tsx";
import { DataTable } from "../data-table/data-table.tsx";
import { Empty } from "../empty/empty.tsx";
import { Grid } from "../grid/grid.tsx";
import { Heading } from "../heading/heading.tsx";
import { Link } from "../link/link.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { Scene } from "../scene/scene.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { Sparkline } from "../sparkline/sparkline.tsx";
import { Stack } from "../stack/stack.tsx";
import { Stat } from "../stat/stat.tsx";
import { Text } from "../text/text.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { createUrlState } from "../url-state/url-state.ts";

const tiles = { "--culmen-grid-min": "13rem" };
const titleRow = { "min-block-size": "2rem" };
const charts = { "--culmen-grid-min": "20rem" };

function Tile(props: {
  label: string;
  value: string;
  usual: string;
  path: readonly number[];
  worse?: boolean;
}) {
  return (
    <Card.Root>
      <Card.Content>
        <Stat.Root tone={props.worse ? "negative" : "neutral"}>
          <Stat.Label>{props.label}</Stat.Label>
          <Stat.Value>{props.value}</Stat.Value>
          <Stat.Change {...(props.worse ? { trend: "up" } : {})}>{props.usual}</Stat.Change>
          <Sparkline values={props.path} tone="neutral" area decorative />
        </Stat.Root>
      </Card.Content>
    </Card.Root>
  );
}

function Tiles(props: { service: Service; range: Range }) {
  const failed = createMemo(() =>
    failedRows(props.service, props.range).map((row) => Number(row["failed"])),
  );
  const response = createMemo(() =>
    responseRows(props.service, props.range).map((row) => Number(row["response"])),
  );
  return (
    <Grid style={tiles}>
      <Tile
        label="Failed requests"
        value={failedText(props.service.failed)}
        usual={`Usually ${failedText(props.service.usualFailed)}`}
        worse={props.service.failed > props.service.usualFailed}
        path={failed()}
      />
      <Tile
        label="Response time"
        value={responseText(props.service.response)}
        usual={`Usually ${responseText(props.service.usualResponse)}`}
        worse={props.service.response > props.service.usualResponse}
        path={response()}
      />
      <Tile
        label="Requests a minute"
        value={requestsText(props.service.requests)}
        usual="As many as usual"
        path={requestsPath(props.service, props.range)}
      />
    </Grid>
  );
}

function Charts(props: { service: Service; range: Range }) {
  const label = (what: string) => `${what} of ${props.service.name}, last ${props.range.label}`;
  return (
    <Grid style={charts}>
      <Stack gap="2">
        <Heading level={3} size="sm">
          Response time in milliseconds
        </Heading>
        <Chart
          aria-label={label("Response time in milliseconds")}
          kind="line"
          data={responseRows(props.service, props.range)}
          x="time"
          xLabel="Time"
          series={[{ key: "response", label: "Response time" }]}
          targets={[{ label: "Limit", value: limits.response }]}
        />
      </Stack>
      <Stack gap="2">
        <Heading level={3} size="sm">
          Failed requests
        </Heading>
        <Chart
          aria-label={label("Failed requests")}
          kind="area"
          data={failedRows(props.service, props.range)}
          x="time"
          xLabel="Time"
          series={[{ key: "failed", label: "Failed requests" }]}
          targets={[{ label: "Limit", value: limits.failed }]}
          format={failedText}
        />
      </Stack>
    </Grid>
  );
}

function AlertCard(props: {
  alert: ServiceAlert;
  service: string;
  href: string;
  acknowledged: boolean;
  onShow: () => void;
  onAcknowledge: () => void;
}) {
  const title = () => `alert-${props.alert.id}`;
  return (
    <Card.Root>
      <Card.Content>
        <Stack gap="2">
          <Stack direction="row" align="center" gap="2" wrap>
            <Badge variant={props.alert.level === "critical" ? "danger" : "warning"}>
              {props.alert.level === "critical" ? "Critical" : "Warning"}
            </Badge>
            <Text size="sm" tone="muted">{`Since ${props.alert.since}`}</Text>
          </Stack>
          <Heading id={title()} level={3} size="sm">
            {props.alert.title}
          </Heading>
          <Text as="p" size="sm" tone="muted">
            {props.alert.detail}
          </Text>
          <Stack direction="row" align="center" justify="between" gap="3" wrap>
            <Link href={props.href} onClick={() => props.onShow()}>
              {props.service}
            </Link>
            <Stack direction="row" align="center" gap="2">
              <Show when={props.acknowledged}>
                <Text size="sm" tone="muted">
                  You are on it
                </Text>
              </Show>
              <Button
                size="sm"
                variant="outline"
                aria-describedby={title()}
                onClick={() => props.onAcknowledge()}
              >
                {props.acknowledged ? "Undo" : "Acknowledge"}
              </Button>
            </Stack>
          </Stack>
        </Stack>
      </Card.Content>
    </Card.Root>
  );
}

function Loading() {
  return (
    <Stack gap="6" role="status" aria-busy="true" aria-label="Loading the readings">
      <Grid style={tiles}>
        <For each={[1, 2, 3]}>{() => <Skeleton style={{ "block-size": "9rem" }} />}</For>
      </Grid>
      <Grid style={charts}>
        <For each={[1, 2]}>{() => <Skeleton style={{ "block-size": "18rem" }} />}</For>
      </Grid>
    </Stack>
  );
}

function Monitoring(props: { reading: Reading; initial?: string; load?: Load }) {
  const source = { source: hashUrl };
  const [scope, setScope] = createUrlState(
    "service",
    urlText(untrack(() => props.initial) ?? everyService),
    source,
  );
  const [rangeParam, setRange] = createUrlState("range", urlText("1h"), source);
  const [load, setLoad] = createSignal<Load>(untrack(() => props.load ?? "ready"));
  const [acknowledged, setAcknowledged] = createSignal<readonly string[]>([]);
  const [said, setSaid] = createSignal("");
  let refresh!: HTMLButtonElement;
  let shownTitle!: HTMLHeadingElement;
  onCleanup(clearHash);

  const range = createMemo(() => ranges.find((entry) => entry.value === rangeParam()) ?? ranges[0]);
  const service = createMemo(
    () => findService(props.reading.services, scope() ?? everyService) ?? props.reading.whole,
  );
  const isWhole = () => service().id === everyService;
  const nameOf = (id: string) => findService(props.reading.services, id)?.name ?? "";
  const sayShown = (id: string) => setSaid(`The readings of ${nameOf(id)} are shown`);
  const linkTo = (id: string) => hashLink({ service: id, range: range().value });
  const open = createMemo(
    () => props.reading.alerts.filter((alert) => !acknowledged().includes(alert.id)).length,
  );

  const update = () => {
    setLoad("ready");
    setSaid(`The readings of ${checkedAt} are shown`);
  };
  const acknowledge = (alert: ServiceAlert) => {
    const isUndone = acknowledged().includes(alert.id);
    setAcknowledged((ids) => (isUndone ? ids.filter((id) => id !== alert.id) : [...ids, alert.id]));
    setSaid(`${alert.title}: ${isUndone ? "open again" : "acknowledged"}`);
  };

  return (
    <AppShell.Root>
      <div
        style={{
          "box-sizing": "border-box",
          "min-block-size": "100dvh",
          padding: "1.5rem clamp(1rem, 4vw, 2rem)",
          background: "var(--culmen-color-bg-canvas)",
          color: "var(--culmen-color-fg-default)",
        }}
      >
        <Stack as="header" direction="row" align="center" gap="3" wrap>
          <Stack gap="1" style={{ flex: "1 1 14rem" }}>
            <Heading level={1} size="xl">
              Service health
            </Heading>
            <Text as="p" tone="muted">
              {load() === "loading"
                ? "Waiting for the first readings."
                : `${summaryOf(props.reading)} Read at ${checkedAt}.`}
            </Text>
          </Stack>
          <ToggleGroup
            aria-label="Time range"
            value={[range().value]}
            deselectable={false}
            onValueChange={(value: string[]) => setRange(value[0] ?? "1h")}
          >
            <For each={ranges}>
              {(entry) => (
                <Toggle variant="outline" value={entry.value}>
                  {entry.label}
                </Toggle>
              )}
            </For>
          </ToggleGroup>
          <Button
            ref={(element: HTMLButtonElement) => (refresh = element)}
            variant="outline"
            startIcon="refresh"
            onClick={update}
          >
            Refresh
          </Button>
        </Stack>
        <AppShell.Main style={{ "padding-block-start": "1.5rem" }}>
          <Show when={load() !== "loading"} fallback={<Loading />}>
            <Stack gap="6">
              <Show when={load() === "stopped"}>
                <Alert.Root variant="warning">
                  <Alert.Title>{`No new readings since ${checkedAt}`}</Alert.Title>
                  <Alert.Description>
                    <Stack gap="2" align="start">
                      The monitoring server does not answer, so the services may be better or worse
                      than shown here.
                      <Button
                        variant="outline"
                        size="sm"
                        startIcon="refresh"
                        onClick={() => {
                          update();
                          refresh.focus();
                        }}
                      >
                        Try again
                      </Button>
                    </Stack>
                  </Alert.Description>
                </Alert.Root>
              </Show>
              <div style={{ display: "flex", "flex-wrap": "wrap", gap: "var(--culmen-space-6)" }}>
                <Stack
                  as="section"
                  aria-labelledby="alerts-title"
                  style={{ flex: "1 1 min(100%, 18rem)", "min-inline-size": 0 }}
                >
                  <Stack direction="row" align="center" style={titleRow}>
                    <Heading id="alerts-title" level={2} size="md">
                      {open() === 0 ? "Alerts" : `Alerts, ${open()} open`}
                    </Heading>
                  </Stack>
                  <Show
                    when={props.reading.alerts.length > 0}
                    fallback={
                      <Card.Root>
                        <Empty
                          headingLevel={3}
                          media={<Scene scene={allDoneScene} />}
                          title="No open alerts"
                          description="An alert shows up here when a service passes one of its limits."
                        />
                      </Card.Root>
                    }
                  >
                    <Stack as="ul" style={{ margin: 0, padding: 0, "list-style": "none" }}>
                      <For each={props.reading.alerts} keyed={(alert) => alert.id}>
                        {(alert) => (
                          <li>
                            <AlertCard
                              alert={alert()}
                              service={nameOf(alert().service)}
                              href={linkTo(alert().service)}
                              onShow={() => sayShown(alert().service)}
                              acknowledged={acknowledged().includes(alert().id)}
                              onAcknowledge={() => acknowledge(alert())}
                            />
                          </li>
                        )}
                      </For>
                    </Stack>
                  </Show>
                </Stack>
                <Stack gap="6" style={{ flex: "999 1 min(100%, 36rem)", "min-inline-size": 0 }}>
                  <Stack as="section" gap="4" aria-labelledby="readings-title">
                    <Stack direction="row" align="center" gap="3" wrap style={titleRow}>
                      <Heading
                        ref={(element: HTMLHeadingElement) => (shownTitle = element)}
                        id="readings-title"
                        level={2}
                        size="md"
                        tabindex="-1"
                        style={{ outline: "none" }}
                      >
                        {service().name}
                      </Heading>
                      <Badge variant={healthVariants[service().health]}>
                        {healthWords[service().health]}
                      </Badge>
                      <Show when={!isWhole()}>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setScope(everyService);
                            shownTitle.focus();
                          }}
                        >
                          Show all services
                        </Button>
                      </Show>
                    </Stack>
                    <Tiles service={service()} range={range()} />
                    <Charts service={service()} range={range()} />
                  </Stack>
                  <Stack as="section" aria-labelledby="services-title">
                    <Heading id="services-title" level={2} size="md">
                      Services
                    </Heading>
                    <DataTable
                      caption={`Services and their parts at ${checkedAt}`}
                      data={props.reading.services}
                      getRowId={(entry) => entry.id}
                      getSubRows={(entry) => entry.parts}
                      defaultExpanded={
                        props.reading.alerts.length > 0 ? ["checkout", "payments"] : []
                      }
                      columns={[
                        {
                          key: "name",
                          header: "Service",
                          sortable: true,
                          cell: (entry) => (
                            <Link
                              href={linkTo(entry.id)}
                              onClick={() => sayShown(entry.id)}
                              aria-current={entry.id === service().id ? "true" : undefined}
                            >
                              {entry.name}
                            </Link>
                          ),
                        },
                        {
                          key: "health",
                          header: "Health",
                          cell: (entry) => (
                            <Badge variant={healthVariants[entry.health]}>
                              {healthWords[entry.health]}
                            </Badge>
                          ),
                        },
                        {
                          key: "failed",
                          header: "Failed",
                          sortable: true,
                          align: "end",
                          cell: (entry) => failedText(entry.failed),
                        },
                        {
                          key: "response",
                          header: "Response",
                          sortable: true,
                          align: "end",
                          nowrap: true,
                          cell: (entry) => responseText(entry.response),
                        },
                        {
                          key: "requests",
                          header: "Requests a minute",
                          sortable: true,
                          align: "end",
                          cell: (entry) => requestsText(entry.requests),
                        },
                      ]}
                    />
                  </Stack>
                </Stack>
              </div>
            </Stack>
          </Show>
        </AppShell.Main>
        <LiveRegion>{said()}</LiveRegion>
      </div>
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Monitoring dashboard",
  parameters: {
    screenshot: { width: 1280, height: 1300 },
    layout: "fullscreen",
    docs: { story: { height: "54rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const MonitoringIncident: Story = {
  parameters: { phoneHeight: 2500 },
  render: () => <Monitoring reading={incident} />,
};

export const MonitoringOneService: Story = {
  render: () => <Monitoring reading={incident} initial="cards" />,
};

export const MonitoringAllClear: Story = { render: () => <Monitoring reading={calm} /> };

export const MonitoringUpdatesStopped: Story = {
  render: () => <Monitoring reading={incident} load="stopped" />,
};

export const MonitoringLoading: Story = {
  render: () => <Monitoring reading={incident} load="loading" />,
};
