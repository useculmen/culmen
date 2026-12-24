import "@culmen/css/badge.css";
import "@culmen/css/breadcrumb.css";
import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/chart.css";
import "@culmen/css/collapsible.css";
import "@culmen/css/drawer.css";
import "@culmen/css/scope-switcher.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/stat.css";
import "@culmen/css/table.css";
import "@culmen/css/tooltip.css";
import type { Scope } from "@culmen/core";
import { createSignal, For } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Badge } from "../badge/badge.tsx";
import { Breadcrumb } from "../breadcrumb/breadcrumb.tsx";
import { Card } from "../card/card.tsx";
import { Chart } from "../chart/chart.tsx";
import { Collapsible } from "../collapsible/collapsible.tsx";
import { ScopeSwitcher } from "../scope-switcher/scope-switcher.tsx";
import { Sidebar, type SidebarRootProps } from "../sidebar/sidebar.tsx";
import { Stat } from "../stat/stat.tsx";
import { Table } from "../table/table.tsx";

const icon = (...paths: string[]) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <For each={paths}>{(d) => <path d={d} />}</For>
  </svg>
);

const icons = {
  home: () => icon("M5 12h-2l9 -9l9 9h-2", "M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7"),
  inbox: () =>
    icon(
      "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z",
      "M4 13h3l3 3h4l3 -3h3",
    ),
  folder: () =>
    icon("M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2"),
  chart: () => icon("M4 20v-6", "M10 20v-12", "M16 20v-8", "M22 20h-20"),
  team: () =>
    icon(
      "M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0",
      "M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2",
      "M16 3.13a4 4 0 0 1 0 7.75",
    ),
  settings: () =>
    icon(
      "M4 6h8",
      "M16 6h4",
      "M4 12h2",
      "M10 12h10",
      "M4 18h11",
      "M19 18h1",
      "M14 4v4",
      "M8 10v4",
      "M17 16v4",
    ),
};

const main: { label: string; icon: () => JSX.Element; badge?: string }[] = [
  { label: "Home", icon: icons.home },
  { label: "Inbox", icon: icons.inbox, badge: "12" },
  { label: "Reports", icon: icons.chart },
  { label: "Team", icon: icons.team },
];

const organizations: readonly Scope[] = [
  { value: "acme", label: "Acme Inc", description: "Enterprise plan" },
  { value: "northwind", label: "Northwind", description: "Team plan" },
];

const teams: Readonly<Record<string, readonly [Scope, ...Scope[]]>> = {
  acme: [
    { value: "design", label: "Design", description: "8 members" },
    { value: "platform", label: "Platform", description: "14 members" },
  ],
  northwind: [{ value: "orders", label: "Orders", description: "5 members" }],
};

const projects: Readonly<Record<string, readonly [Scope, ...Scope[]]>> = {
  design: [
    { value: "culmen", label: "Culmen" },
    { value: "meridian", label: "Meridian" },
    { value: "atlas", label: "Atlas" },
  ],
  platform: [
    { value: "gateway", label: "Gateway" },
    { value: "billing", label: "Billing" },
  ],
  orders: [{ value: "tracking", label: "Order tracking" }],
};

const nameOf = (scopes: readonly Scope[], value: string) =>
  scopes.find((scope) => scope.value === value)?.label;

const createPlace = () => {
  const [organization, setOrganization] = createSignal("acme");
  const [team, setTeam] = createSignal("design");
  const [project, setProject] = createSignal("culmen");
  const openTeam = (next: string) => {
    setTeam(next);
    setProject(projects[next]![0].value);
  };
  const openOrganization = (next: string) => {
    setOrganization(next);
    openTeam(teams[next]![0].value);
  };
  const teamList = () => teams[organization()]!;
  const projectList = () => projects[team()]!;
  return {
    organization,
    openOrganization,
    team,
    openTeam,
    teams: teamList,
    teamName: () => nameOf(teamList(), team()),
    project,
    openProject: setProject,
    projects: projectList,
    projectName: () => nameOf(projectList(), project()),
  };
};

type Place = ReturnType<typeof createPlace>;

const screenshot = { width: 1024, height: 640 };

const Organization = (props: { place: Place }) => (
  <Sidebar.Header>
    <ScopeSwitcher
      size="lg"
      label="Organization"
      scopes={organizations}
      value={props.place.organization()}
      onValueChange={props.place.openOrganization}
      createLabel="Create organization"
      onCreate={() => {}}
    />
  </Sidebar.Header>
);

const Account = () => (
  <Sidebar.Footer>
    <Sidebar.Menu>
      <Sidebar.MenuItem>
        <Sidebar.MenuLink href="#" icon={icons.settings()}>
          Settings
        </Sidebar.MenuLink>
      </Sidebar.MenuItem>
    </Sidebar.Menu>
  </Sidebar.Footer>
);

const MainGroup = (props: { atHome: boolean }) => (
  <Sidebar.Group label="Workspace">
    <Sidebar.Menu>
      <For each={main}>
        {(item, index) => (
          <Sidebar.MenuItem>
            <Sidebar.MenuLink
              href="#"
              icon={item.icon()}
              current={props.atHome && index() === 0}
              {...(item.badge ? { badge: item.badge } : {})}
            >
              {item.label}
            </Sidebar.MenuLink>
          </Sidebar.MenuItem>
        )}
      </For>
    </Sidebar.Menu>
  </Sidebar.Group>
);

const ProjectsGroup = (props: { place: Place; atHome: boolean }) => (
  <Sidebar.Group label="Projects">
    <Sidebar.Menu>
      <For each={props.place.projects()} keyed={(project) => project.value}>
        {(project) => (
          <Sidebar.MenuItem>
            <Sidebar.MenuLink
              href="#"
              icon={icons.folder()}
              current={!props.atHome && project().value === props.place.project()}
            >
              {project().label}
            </Sidebar.MenuLink>
          </Sidebar.MenuItem>
        )}
      </For>
    </Sidebar.Menu>
  </Sidebar.Group>
);

const PageHeader = (props: { place: Place; trail: boolean }) => (
  <header
    style={{
      display: "flex",
      "align-items": "center",
      gap: "0.5rem",
      padding: "0.5rem 1rem",
      "border-block-end": "1px solid var(--culmen-color-border-default)",
    }}
  >
    <Sidebar.Trigger />
    {props.trail ? (
      <Breadcrumb.Root>
        <Breadcrumb.Item
          href="#"
          switcher={
            <ScopeSwitcher
              compact
              label="Team"
              scopes={props.place.teams()}
              value={props.place.team()}
              onValueChange={props.place.openTeam}
            />
          }
        >
          {props.place.teamName()}
        </Breadcrumb.Item>
        <Breadcrumb.Item
          current
          switcher={
            <ScopeSwitcher
              compact
              label="Project"
              scopes={props.place.projects()}
              value={props.place.project()}
              onValueChange={props.place.openProject}
            />
          }
        >
          {props.place.projectName()}
        </Breadcrumb.Item>
      </Breadcrumb.Root>
    ) : (
      <strong>Home</strong>
    )}
  </header>
);

const Placeholder = () => (
  <div
    style={{
      display: "grid",
      gap: "1rem",
      padding: "1rem",
      "grid-template-columns": "repeat(auto-fit, minmax(min(12rem, 100%), 1fr))",
    }}
  >
    <For each={[1, 2, 3]}>
      {() => (
        <div
          style={{
            "block-size": "8rem",
            "border-radius": "var(--culmen-radius-control)",
            background: "var(--culmen-color-bg-hover)",
          }}
        />
      )}
    </For>
  </div>
);

const Layout = (
  props: SidebarRootProps & {
    defaultOpen?: boolean;
    trail?: boolean;
    content?: JSX.Element;
  },
) => {
  const place = createPlace();
  return (
    <Sidebar.Provider defaultOpen={props.defaultOpen ?? true}>
      <Sidebar.Root
        {...(props.side ? { side: props.side } : {})}
        {...(props.variant ? { variant: props.variant } : {})}
        {...(props.collapsible ? { collapsible: props.collapsible } : {})}
      >
        <Organization place={place} />
        <Sidebar.Content>
          <MainGroup atHome={!props.trail} />
          <ProjectsGroup place={place} atHome={!props.trail} />
        </Sidebar.Content>
        <Account />
        <Sidebar.Rail />
      </Sidebar.Root>
      <Sidebar.Inset id="main" tabindex="-1">
        <PageHeader place={place} trail={props.trail ?? false} />
        {props.content ?? <Placeholder />}
      </Sidebar.Inset>
    </Sidebar.Provider>
  );
};

const meta = {
  title: "Blocks/App shell",
  parameters: { screenshot, layout: "fullscreen", docs: { story: { height: "48rem" } } },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const GroupedNavigation: Story = { render: () => <Layout /> };

function SectionsLayout() {
  const place = createPlace();
  return (
    <Sidebar.Provider>
      <Sidebar.Root>
        <Organization place={place} />
        <Sidebar.Content>
          <For each={["Getting started", "Components", "Blocks"]}>
            {(section, index) => (
              <Collapsible.Root defaultOpen={index() < 2}>
                <Sidebar.Group>
                  <Collapsible.Trigger class="culmen-sidebar__entry">
                    <span class="culmen-sidebar__label">{section}</span>
                  </Collapsible.Trigger>
                  <Collapsible.Panel>
                    <Sidebar.SubMenu>
                      <For each={["Overview", "Installation", "Theming"]}>
                        {(page, at) => (
                          <Sidebar.MenuItem>
                            <Sidebar.MenuLink href="#" current={index() === 0 && at() === 1}>
                              {page}
                            </Sidebar.MenuLink>
                          </Sidebar.MenuItem>
                        )}
                      </For>
                    </Sidebar.SubMenu>
                  </Collapsible.Panel>
                </Sidebar.Group>
              </Collapsible.Root>
            )}
          </For>
        </Sidebar.Content>
      </Sidebar.Root>
      <Sidebar.Inset id="main" tabindex="-1">
        <PageHeader place={place} trail />
        <Placeholder />
      </Sidebar.Inset>
    </Sidebar.Provider>
  );
}

export const CollapsibleSections: Story = { render: () => <SectionsLayout /> };

export const CollapsedToIcons: Story = {
  render: () => <Layout collapsible="icon" defaultOpen={false} />,
};

export const FloatingWithBreadcrumb: Story = {
  render: () => <Layout variant="floating" trail />,
};

export const InsetWithBreadcrumb: Story = {
  render: () => <Layout variant="inset" trail />,
};

export const EndSide: Story = { render: () => <Layout side="end" /> };

const rows = [
  { name: "Checkout redesign", owner: "Priya", status: "In review", points: 8 },
  { name: "Sidebar keyboard", owner: "Sam", status: "Done", points: 3 },
  { name: "Billing export", owner: "Lee", status: "In progress", points: 5 },
  { name: "Audit log", owner: "Ana", status: "Planned", points: 13 },
];

const stats = [
  {
    label: "Revenue",
    value: "$45,231",
    note: "+20.1% from last month",
    tone: "positive",
    trend: "up",
  },
  { label: "Active users", value: "2,350", note: "+180 this week", tone: "positive", trend: "up" },
  { label: "Open issues", value: "12", note: "4 need review", tone: "neutral", trend: undefined },
] as const;

const revenue = [
  { month: "Jan", value: 29400 },
  { month: "Feb", value: 31800 },
  { month: "Mar", value: 30600 },
  { month: "Apr", value: 36200 },
  { month: "May", value: 37650 },
  { month: "Jun", value: 45231 },
];

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const Dashboard: Story = {
  parameters: { screenshot: { width: 1024, height: 820 }, phoneHeight: 1300 },
  render: () => (
    <Layout
      collapsible="icon"
      trail
      content={
        <div
          style={{
            display: "grid",
            "grid-template-columns": "minmax(0, 1fr)",
            gap: "1rem",
            padding: "1rem",
          }}
        >
          <div
            style={{
              display: "grid",
              gap: "1rem",
              "grid-template-columns": "repeat(auto-fit, minmax(min(12rem, 100%), 1fr))",
            }}
          >
            <For each={stats}>
              {(stat) => (
                <Card.Root>
                  <Card.Content>
                    <Stat.Root tone={stat.tone}>
                      <Stat.Label>{stat.label}</Stat.Label>
                      <Stat.Value>{stat.value}</Stat.Value>
                      <Stat.Change trend={stat.trend}>{stat.note}</Stat.Change>
                    </Stat.Root>
                  </Card.Content>
                </Card.Root>
              )}
            </For>
          </div>
          <Chart
            aria-label="Revenue by month"
            data={revenue}
            x="month"
            xLabel="Month"
            series={[{ key: "value", label: "Revenue" }]}
            format={(value) => dollars.format(value)}
          />
          <div
            role="group"
            aria-label="Work in this sprint"
            tabindex="0"
            style={{ "overflow-x": "auto" }}
          >
            <Table.Root>
              <Table.Caption>Work in this sprint</Table.Caption>
              <Table.Head>
                <Table.Row>
                  <Table.Header>Item</Table.Header>
                  <Table.Header>Owner</Table.Header>
                  <Table.Header>Status</Table.Header>
                  <Table.Header align="end">Points</Table.Header>
                </Table.Row>
              </Table.Head>
              <Table.Body>
                <For each={rows}>
                  {(row) => (
                    <Table.Row>
                      <Table.Cell>{row.name}</Table.Cell>
                      <Table.Cell>{row.owner}</Table.Cell>
                      <Table.Cell>
                        <Badge>{row.status}</Badge>
                      </Table.Cell>
                      <Table.Cell align="end">{row.points}</Table.Cell>
                    </Table.Row>
                  )}
                </For>
              </Table.Body>
            </Table.Root>
          </div>
        </div>
      }
    />
  ),
};
