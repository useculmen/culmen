import "@culmen/css/breadcrumb.css";
import "@culmen/css/scope-switcher.css";
import type { Scope } from "@culmen/core";
import spec from "@culmen/core/specs/scope-switcher";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Breadcrumb } from "../breadcrumb/breadcrumb.tsx";
import { ScopeSwitcher } from "./scope-switcher.tsx";

const organizations: readonly Scope[] = [
  { value: "acme", label: "Acme Inc", description: "Enterprise plan" },
  { value: "northwind", label: "Northwind", description: "Team plan" },
  { value: "ada", label: "Ada Okafor", description: "Personal" },
];

const teams: Readonly<Record<string, readonly Scope[]>> = {
  acme: [
    { value: "design", label: "Design", description: "8 members" },
    { value: "platform", label: "Platform", description: "14 members" },
  ],
  northwind: [{ value: "orders", label: "Orders", description: "5 members" }],
  ada: [{ value: "personal", label: "Personal", description: "Only you" }],
};

const projects: Readonly<Record<string, readonly Scope[]>> = {
  design: [
    { value: "website", label: "Website" },
    { value: "brand", label: "Brand guide" },
  ],
  platform: [
    { value: "gateway", label: "API gateway" },
    { value: "billing", label: "Billing" },
    { value: "search", label: "Search" },
  ],
  orders: [{ value: "tracking", label: "Order tracking" }],
  personal: [{ value: "notes", label: "Notes" }],
};

const nameOf = (scopes: readonly Scope[], value: string) =>
  scopes.find((scope) => scope.value === value)?.label;

const meta = {
  title: "Components/Navigation/ScopeSwitcher",
  component: ScopeSwitcher,
  parameters: { spec, docs: { story: { height: "24rem" } } },
  args: { label: "Organization", scopes: organizations, defaultValue: "acme" },
} satisfies Meta<typeof ScopeSwitcher>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithDescription: Story = {
  args: { size: "lg", createLabel: "Create organization", onCreate: () => {} },
  render: (args) => (
    <div style={{ "max-inline-size": "16rem" }}>
      <ScopeSwitcher {...args} />
    </div>
  ),
};

export const TeamsByOrganization: Story = {
  render: () => (
    <ScopeSwitcher
      label="Team"
      defaultValue="platform"
      scopes={organizations.flatMap((organization) =>
        teams[organization.value]!.map((team) => ({ ...team, group: organization.label })),
      )}
    />
  ),
};

function Levels() {
  const [organization, setOrganization] = createSignal("acme");
  const [team, setTeam] = createSignal("platform");
  const [project, setProject] = createSignal("gateway");
  const openTeam = (next: string) => {
    setTeam(next);
    setProject(projects[next]![0]!.value);
  };
  const openOrganization = (next: string) => {
    setOrganization(next);
    openTeam(teams[next]![0]!.value);
  };
  return (
    <Breadcrumb.Root separator="slash" aria-label="Where you are">
      <Breadcrumb.Item
        href="#"
        switcher={
          <ScopeSwitcher
            compact
            label="Organization"
            scopes={organizations}
            value={organization()}
            onValueChange={openOrganization}
          />
        }
      >
        {nameOf(organizations, organization())}
      </Breadcrumb.Item>
      <Breadcrumb.Item
        href="#"
        switcher={
          <ScopeSwitcher
            compact
            label="Team"
            scopes={teams[organization()]!}
            value={team()}
            onValueChange={openTeam}
          />
        }
      >
        {nameOf(teams[organization()]!, team())}
      </Breadcrumb.Item>
      <Breadcrumb.Item
        current
        switcher={
          <ScopeSwitcher
            compact
            label="Project"
            scopes={projects[team()]!}
            value={project()}
            onValueChange={setProject}
            createLabel="Create project"
            onCreate={() => {}}
          />
        }
      >
        {nameOf(projects[team()]!, project())}
      </Breadcrumb.Item>
    </Breadcrumb.Root>
  );
}

export const SeveralLevels: Story = { render: () => <Levels /> };
