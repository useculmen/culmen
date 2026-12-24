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
import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Alert } from "../alert/index.ts";
import { AppShell } from "../app-shell/index.ts";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { Card } from "../card/index.ts";
import { Chart } from "../chart/chart.tsx";
import { DataTable } from "../data-table/data-table.tsx";
import type { DataTableColumnProps } from "../data-table/types.ts";
import { Empty } from "../empty/index.ts";
import { Grid } from "../grid/grid.tsx";
import { Heading } from "../heading/heading.tsx";
import { Link } from "../link/link.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { Scene } from "../scene/scene.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { Sparkline } from "../sparkline/sparkline.tsx";
import { Stack } from "../stack/stack.tsx";
import { Stat } from "../stat/index.ts";
import { Text } from "../text/text.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { useUrlState } from "../url-state/index.ts";

const tiles = { "--culmen-grid-min": "13rem" } as CSSProperties;
const titleRow = { minBlockSize: "2rem" };
const charts = { "--culmen-grid-min": "20rem" } as CSSProperties;
const source = { source: hashUrl };
const rangeText = urlText("1h");

interface TileProps {
  label: string;
  value: string;
  usual: string;
  path: readonly number[];
  isWorse?: boolean;
}

function Tile({ label, value, usual, path, isWorse = false }: TileProps) {
  return (
    <Card.Root>
      <Card.Content>
        <Stat.Root tone={isWorse ? "negative" : "neutral"}>
          <Stat.Label>{label}</Stat.Label>
          <Stat.Value>{value}</Stat.Value>
          <Stat.Change trend={isWorse ? "up" : undefined}>{usual}</Stat.Change>
          <Sparkline values={path} tone="neutral" area decorative />
        </Stat.Root>
      </Card.Content>
    </Card.Root>
  );
}

interface ReadingsProps {
  service: Service;
  range: Range;
}

function Tiles({ service, range }: ReadingsProps) {
  return (
    <Grid style={tiles}>
      <Tile
        label="Failed requests"
        value={failedText(service.failed)}
        usual={`Usually ${failedText(service.usualFailed)}`}
        isWorse={service.failed > service.usualFailed}
        path={failedRows(service, range).map((row) => Number(row["failed"]))}
      />
      <Tile
        label="Response time"
        value={responseText(service.response)}
        usual={`Usually ${responseText(service.usualResponse)}`}
        isWorse={service.response > service.usualResponse}
        path={responseRows(service, range).map((row) => Number(row["response"]))}
      />
      <Tile
        label="Requests a minute"
        value={requestsText(service.requests)}
        usual="As many as usual"
        path={requestsPath(service, range)}
      />
    </Grid>
  );
}

function Charts({ service, range }: ReadingsProps) {
  const label = (what: string) => `${what} of ${service.name}, last ${range.label}`;
  return (
    <Grid style={charts}>
      <Stack gap="2">
        <Heading level={3} size="sm">
          Response time in milliseconds
        </Heading>
        <Chart
          aria-label={label("Response time in milliseconds")}
          kind="line"
          data={responseRows(service, range)}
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
          data={failedRows(service, range)}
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

interface AlertCardProps {
  alert: ServiceAlert;
  service: string;
  href: string;
  isAcknowledged: boolean;
  onShow: () => void;
  onAcknowledge: () => void;
}

function AlertCard({
  alert: { id, level, since, title, detail },
  service,
  href,
  isAcknowledged,
  onShow,
  onAcknowledge,
}: AlertCardProps) {
  const isCritical = level === "critical";
  return (
    <Card.Root>
      <Card.Content>
        <Stack gap="2">
          <Stack direction="row" align="center" gap="2" wrap>
            <Badge variant={isCritical ? "danger" : "warning"}>
              {isCritical ? "Critical" : "Warning"}
            </Badge>
            <Text size="sm" tone="muted">{`Since ${since}`}</Text>
          </Stack>
          <Heading id={`alert-${id}`} level={3} size="sm">
            {title}
          </Heading>
          <Text as="p" size="sm" tone="muted">
            {detail}
          </Text>
          <Stack direction="row" align="center" justify="between" gap="3" wrap>
            <Link href={href} onClick={onShow}>
              {service}
            </Link>
            <Stack direction="row" align="center" gap="2">
              {isAcknowledged && (
                <Text size="sm" tone="muted">
                  You are on it
                </Text>
              )}
              <Button
                size="sm"
                variant="outline"
                aria-describedby={`alert-${id}`}
                onClick={onAcknowledge}
              >
                {isAcknowledged ? "Undo" : "Acknowledge"}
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
        <Skeleton style={{ blockSize: "9rem" }} />
        <Skeleton style={{ blockSize: "9rem" }} />
        <Skeleton style={{ blockSize: "9rem" }} />
      </Grid>
      <Grid style={charts}>
        <Skeleton style={{ blockSize: "18rem" }} />
        <Skeleton style={{ blockSize: "18rem" }} />
      </Grid>
    </Stack>
  );
}

interface LinkCellOptions {
  shown: string;
  range: string;
  onShow: (id: string) => void;
}

const linkCell = ({ shown, range, onShow }: LinkCellOptions) =>
  function serviceLink({ id, name }: Service) {
    return (
      <Link
        href={hashLink({ service: id, range })}
        onClick={() => onShow(id)}
        aria-current={id === shown ? "true" : undefined}
      >
        {name}
      </Link>
    );
  };

const healthCell = ({ health }: Service) => (
  <Badge variant={healthVariants[health]}>{healthWords[health]}</Badge>
);

interface ServicesProps extends LinkCellOptions {
  reading: Reading;
}

const Services = memo(function Services({ reading, shown, range, onShow }: ServicesProps) {
  const columns: DataTableColumnProps<Service>[] = [
    {
      key: "name",
      header: "Service",
      sortable: true,
      cell: linkCell({ shown, range, onShow }),
    },
    {
      key: "health",
      header: "Health",
      cell: healthCell,
    },
    {
      key: "failed",
      header: "Failed",
      sortable: true,
      align: "end",
      cell: ({ failed }) => failedText(failed),
    },
    {
      key: "response",
      header: "Response",
      sortable: true,
      align: "end",
      nowrap: true,
      cell: ({ response }) => responseText(response),
    },
    {
      key: "requests",
      header: "Requests a minute",
      sortable: true,
      align: "end",
      cell: ({ requests }) => requestsText(requests),
    },
  ];
  return (
    <Stack as="section" aria-labelledby="services-title">
      <Heading id="services-title" level={2} size="md">
        Services
      </Heading>
      <DataTable
        caption={`Services and their parts at ${checkedAt}`}
        data={reading.services}
        getRowId={(entry) => entry.id}
        getSubRows={(entry) => entry.parts}
        defaultExpanded={reading.alerts.length > 0 ? ["checkout", "payments"] : []}
        columns={columns}
      />
    </Stack>
  );
});

function Monitoring({
  reading,
  initial = everyService,
  load: firstLoad = "ready",
}: {
  reading: Reading;
  initial?: string;
  load?: Load;
}) {
  const [serviceText] = useState(() => urlText(initial));
  const [scope, setScope] = useUrlState("service", serviceText, source);
  const [rangeParam, setRange] = useUrlState("range", rangeText, source);
  const [load, setLoad] = useState(firstLoad);
  const [acknowledged, setAcknowledged] = useState<readonly string[]>([]);
  const [said, setSaid] = useState("");
  const refresh = useRef<HTMLButtonElement>(null);
  const shownTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => clearHash, []);

  const range = ranges.find(({ value }) => value === rangeParam) ?? ranges[0];
  const service = findService(reading.services, scope ?? everyService) ?? reading.whole;
  const nameOf = (id: string) => findService(reading.services, id)?.name ?? "";
  const sayShown = (id: string) => setSaid(`The readings of ${nameOf(id)} are shown`);
  const open = reading.alerts.filter(({ id }) => !acknowledged.includes(id)).length;

  const update = () => {
    setLoad("ready");
    setSaid(`The readings of ${checkedAt} are shown`);
  };
  const acknowledge = ({ id, title }: ServiceAlert) => {
    const isUndone = acknowledged.includes(id);
    setAcknowledged(
      isUndone ? acknowledged.filter((entry) => entry !== id) : [...acknowledged, id],
    );
    setSaid(`${title}: ${isUndone ? "open again" : "acknowledged"}`);
  };

  return (
    <AppShell.Root>
      <div
        style={{
          boxSizing: "border-box",
          minBlockSize: "100dvh",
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
              {load === "loading"
                ? "Waiting for the first readings."
                : `${summaryOf(reading)} Read at ${checkedAt}.`}
            </Text>
          </Stack>
          <ToggleGroup
            aria-label="Time range"
            value={[range.value]}
            deselectable={false}
            onValueChange={([next]) => setRange(next ?? "1h")}
          >
            <>
              {ranges.map(({ value, label }) => (
                <Toggle key={value} variant="outline" value={value}>
                  {label}
                </Toggle>
              ))}
            </>
          </ToggleGroup>
          <Button ref={refresh} variant="outline" startIcon="refresh" onClick={update}>
            Refresh
          </Button>
        </Stack>
        <AppShell.Main style={{ paddingBlockStart: "1.5rem" }}>
          {load === "loading" ? (
            <Loading />
          ) : (
            <Stack gap="6">
              {load === "stopped" && (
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
                          refresh.current?.focus();
                        }}
                      >
                        Try again
                      </Button>
                    </Stack>
                  </Alert.Description>
                </Alert.Root>
              )}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--culmen-space-6)" }}>
                <Stack
                  as="section"
                  aria-labelledby="alerts-title"
                  style={{ flex: "1 1 min(100%, 18rem)", minInlineSize: 0 }}
                >
                  <Stack direction="row" align="center" style={titleRow}>
                    <Heading id="alerts-title" level={2} size="md">
                      {open === 0 ? "Alerts" : `Alerts, ${open} open`}
                    </Heading>
                  </Stack>
                  {reading.alerts.length === 0 ? (
                    <Card.Root>
                      <Empty
                        headingLevel={3}
                        media={<Scene scene={allDoneScene} />}
                        title="No open alerts"
                        description="An alert shows up here when a service passes one of its limits."
                      />
                    </Card.Root>
                  ) : (
                    <Stack as="ul" style={{ margin: 0, padding: 0, listStyle: "none" }}>
                      {reading.alerts.map((alert) => (
                        <li key={alert.id}>
                          <AlertCard
                            alert={alert}
                            service={nameOf(alert.service)}
                            href={hashLink({ service: alert.service, range: range.value })}
                            isAcknowledged={acknowledged.includes(alert.id)}
                            onShow={() => sayShown(alert.service)}
                            onAcknowledge={() => acknowledge(alert)}
                          />
                        </li>
                      ))}
                    </Stack>
                  )}
                </Stack>
                <Stack gap="6" style={{ flex: "999 1 min(100%, 36rem)", minInlineSize: 0 }}>
                  <Stack as="section" gap="4" aria-labelledby="readings-title">
                    <Stack direction="row" align="center" gap="3" wrap style={titleRow}>
                      <Heading
                        ref={shownTitle}
                        id="readings-title"
                        level={2}
                        size="md"
                        tabIndex={-1}
                        style={{ outline: "none" }}
                      >
                        {service.name}
                      </Heading>
                      <Badge variant={healthVariants[service.health]}>
                        {healthWords[service.health]}
                      </Badge>
                      {service.id !== everyService && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setScope(everyService);
                            shownTitle.current?.focus();
                          }}
                        >
                          Show all services
                        </Button>
                      )}
                    </Stack>
                    <Tiles service={service} range={range} />
                    <Charts service={service} range={range} />
                  </Stack>
                  <Services
                    reading={reading}
                    shown={service.id}
                    range={range.value}
                    onShow={sayShown}
                  />
                </Stack>
              </div>
            </Stack>
          )}
        </AppShell.Main>
        <LiveRegion>{said}</LiveRegion>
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
