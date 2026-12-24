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
import {
  dollars,
  iconPaths,
  main,
  nameOf,
  organizations,
  projects,
  revenue,
  rows,
  sectionPages,
  sections,
  stats,
  teams,
} from "@culmen/conformance/samples/app-shell";
import { memo, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "../badge/badge.tsx";
import { Breadcrumb } from "../breadcrumb/index.ts";
import { Card } from "../card/index.ts";
import { Chart } from "../chart/chart.tsx";
import { Collapsible } from "../collapsible/index.ts";
import { ScopeSwitcher } from "../scope-switcher/scope-switcher.tsx";
import { Sidebar } from "../sidebar/index.ts";
import type { SidebarRootProps } from "../sidebar/types.ts";
import { Stat } from "../stat/index.ts";
import { Table } from "../table/index.ts";

const icon = (paths: readonly string[]) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <>
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </>
  </svg>
);

const createPlace = () => {
  const listeners = new Set<() => void>();
  let state = { organization: "acme", team: "design", project: "culmen" };
  const set = (next: Partial<typeof state>) => {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };
  const openTeam = (team: string) => set({ team, project: projects[team]![0].value });
  return {
    state: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    openOrganization: (organization: string) => {
      const team = teams[organization]![0].value;
      set({ organization, team, project: projects[team]![0].value });
    },
    openTeam,
    openProject: (project: string) => set({ project }),
  };
};

type Place = ReturnType<typeof createPlace>;

interface PlaceProps {
  place: Place;
}

function usePlace<T>({ subscribe, state }: Place, read: (state: ReturnType<Place["state"]>) => T) {
  const snapshot = () => read(state());
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

const screenshot = { width: 1024, height: 640 };

const createNothing = () => {};

function Organization({ place }: PlaceProps) {
  const organization = usePlace(place, (state) => state.organization);
  return (
    <Sidebar.Header>
      <ScopeSwitcher
        size="lg"
        label="Organization"
        scopes={organizations}
        value={organization}
        onValueChange={place.openOrganization}
        createLabel="Create organization"
        onCreate={createNothing}
      />
    </Sidebar.Header>
  );
}

const Account = () => (
  <Sidebar.Footer>
    <Sidebar.Menu>
      <Sidebar.MenuItem>
        <Sidebar.MenuLink href="#" icon={icon(iconPaths.settings)}>
          Settings
        </Sidebar.MenuLink>
      </Sidebar.MenuItem>
    </Sidebar.Menu>
  </Sidebar.Footer>
);

const MainGroup = ({ atHome }: { atHome: boolean }) => (
  <Sidebar.Group label="Workspace">
    <Sidebar.Menu>
      <>
        {main.map((item, index) => (
          <Sidebar.MenuItem key={item.label}>
            <Sidebar.MenuLink
              href="#"
              icon={icon(iconPaths[item.icon])}
              current={atHome && index === 0}
              {...(item.badge ? { badge: item.badge } : {})}
            >
              {item.label}
            </Sidebar.MenuLink>
          </Sidebar.MenuItem>
        ))}
      </>
    </Sidebar.Menu>
  </Sidebar.Group>
);

const ProjectItem = memo(function ProjectItem({
  label,
  current,
}: {
  label: string;
  current: boolean;
}) {
  return (
    <Sidebar.MenuItem>
      <Sidebar.MenuLink href="#" icon={icon(iconPaths.folder)} current={current}>
        {label}
      </Sidebar.MenuLink>
    </Sidebar.MenuItem>
  );
});

function ProjectsGroup({ place, atHome }: PlaceProps & { atHome: boolean }) {
  const team = usePlace(place, (state) => state.team);
  const open = usePlace(place, (state) => state.project);
  return (
    <Sidebar.Group label="Projects">
      <Sidebar.Menu>
        <>
          {projects[team]!.map((project) => (
            <ProjectItem
              key={project.value}
              label={project.label}
              current={!atHome && project.value === open}
            />
          ))}
        </>
      </Sidebar.Menu>
    </Sidebar.Group>
  );
}

function TeamCrumb({ place }: PlaceProps) {
  const organization = usePlace(place, (state) => state.organization);
  const team = usePlace(place, (state) => state.team);
  const scopes = teams[organization]!;
  return (
    <Breadcrumb.Item
      href="#"
      switcher={
        <ScopeSwitcher
          compact
          label="Team"
          scopes={scopes}
          value={team}
          onValueChange={place.openTeam}
        />
      }
    >
      {nameOf(scopes, team)}
    </Breadcrumb.Item>
  );
}

function ProjectCrumb({ place }: PlaceProps) {
  const team = usePlace(place, (state) => state.team);
  const project = usePlace(place, (state) => state.project);
  const scopes = projects[team]!;
  return (
    <Breadcrumb.Item
      current
      switcher={
        <ScopeSwitcher
          compact
          label="Project"
          scopes={scopes}
          value={project}
          onValueChange={place.openProject}
        />
      }
    >
      {nameOf(scopes, project)}
    </Breadcrumb.Item>
  );
}

const PageHeader = ({ place, trail }: PlaceProps & { trail: boolean }) => (
  <header
    style={{
      display: "flex",
      alignItems: "center",
      gap: "0.5rem",
      padding: "0.5rem 1rem",
      borderBlockEnd: "1px solid var(--culmen-color-border-default)",
    }}
  >
    <Sidebar.Trigger />
    {trail ? (
      <Breadcrumb.Root>
        <TeamCrumb place={place} />
        <ProjectCrumb place={place} />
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
      gridTemplateColumns: "repeat(auto-fit, minmax(min(12rem, 100%), 1fr))",
    }}
  >
    <>
      {[1, 2, 3].map((block) => (
        <div
          key={block}
          style={{
            blockSize: "8rem",
            borderRadius: "var(--culmen-radius-control)",
            background: "var(--culmen-color-bg-hover)",
          }}
        />
      ))}
    </>
  </div>
);

interface LayoutProps extends Pick<SidebarRootProps, "side" | "variant" | "collapsible"> {
  defaultOpen?: boolean;
  trail?: boolean;
  content?: ReactNode;
}

function Layout({
  side,
  variant,
  collapsible,
  defaultOpen = true,
  trail = false,
  content,
}: LayoutProps) {
  const [place] = useState(createPlace);
  return (
    <Sidebar.Provider defaultOpen={defaultOpen}>
      <Sidebar.Root
        {...(side ? { side } : {})}
        {...(variant ? { variant } : {})}
        {...(collapsible ? { collapsible } : {})}
      >
        <Organization place={place} />
        <Sidebar.Content>
          <MainGroup atHome={!trail} />
          <ProjectsGroup place={place} atHome={!trail} />
        </Sidebar.Content>
        <Account />
        <Sidebar.Rail />
      </Sidebar.Root>
      <Sidebar.Inset id="main" tabIndex={-1}>
        <PageHeader place={place} trail={trail} />
        {content ?? <Placeholder />}
      </Sidebar.Inset>
    </Sidebar.Provider>
  );
}

const meta = {
  title: "Blocks/App shell",
  parameters: { screenshot, layout: "fullscreen", docs: { story: { height: "48rem" } } },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const GroupedNavigation: Story = { render: () => <Layout /> };

function SectionsLayout() {
  const [place] = useState(createPlace);
  return (
    <Sidebar.Provider>
      <Sidebar.Root>
        <Organization place={place} />
        <Sidebar.Content>
          <>
            {sections.map((section, index) => (
              <Collapsible.Root key={section} defaultOpen={index < 2}>
                <Sidebar.Group>
                  <Collapsible.Trigger className="culmen-sidebar__entry">
                    <span className="culmen-sidebar__label">{section}</span>
                  </Collapsible.Trigger>
                  <Collapsible.Panel>
                    <Sidebar.SubMenu>
                      <>
                        {sectionPages.map((page, at) => (
                          <Sidebar.MenuItem key={page}>
                            <Sidebar.MenuLink href="#" current={index === 0 && at === 1}>
                              {page}
                            </Sidebar.MenuLink>
                          </Sidebar.MenuItem>
                        ))}
                      </>
                    </Sidebar.SubMenu>
                  </Collapsible.Panel>
                </Sidebar.Group>
              </Collapsible.Root>
            ))}
          </>
        </Sidebar.Content>
      </Sidebar.Root>
      <Sidebar.Inset id="main" tabIndex={-1}>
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
            gridTemplateColumns: "minmax(0, 1fr)",
            gap: "1rem",
            padding: "1rem",
          }}
        >
          <div
            style={{
              display: "grid",
              gap: "1rem",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(12rem, 100%), 1fr))",
            }}
          >
            <>
              {stats.map((stat) => (
                <Card.Root key={stat.label}>
                  <Card.Content>
                    <Stat.Root tone={stat.tone}>
                      <Stat.Label>{stat.label}</Stat.Label>
                      <Stat.Value>{stat.value}</Stat.Value>
                      <Stat.Change trend={stat.trend}>{stat.note}</Stat.Change>
                    </Stat.Root>
                  </Card.Content>
                </Card.Root>
              ))}
            </>
          </div>
          <Chart
            aria-label="Revenue by month"
            data={revenue}
            x="month"
            xLabel="Month"
            series={[{ key: "value", label: "Revenue" }]}
            format={dollars.format}
          />
          <div
            role="group"
            aria-label="Work in this sprint"
            tabIndex={0}
            style={{ overflowX: "auto" }}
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
                <>
                  {rows.map((row) => (
                    <Table.Row key={row.name}>
                      <Table.Cell>{row.name}</Table.Cell>
                      <Table.Cell>{row.owner}</Table.Cell>
                      <Table.Cell>
                        <Badge>{row.status}</Badge>
                      </Table.Cell>
                      <Table.Cell align="end">{row.points}</Table.Cell>
                    </Table.Row>
                  ))}
                </>
              </Table.Body>
            </Table.Root>
          </div>
        </div>
      }
    />
  ),
};
