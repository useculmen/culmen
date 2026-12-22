import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/data-table.css";
import "@culmen/css/field.css";
import "@culmen/css/filter-bar.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/input-group.css";
import "@culmen/css/pagination.css";
import "@culmen/css/radio-group.css";
import "@culmen/css/switch.css";
import "@culmen/css/table.css";
import "@culmen/css/tabs.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import "@culmen/css/visually-hidden.css";
import { matchesFilters, type FilterField, type GridFilter } from "@culmen/core/filter";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { DataTable } from "../data-table/data-table.tsx";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { RadioGroup } from "../radio-group/radio-group.tsx";
import { Switch } from "../switch/switch.tsx";
import { Tabs } from "../tabs/tabs.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import { withIcons } from "../story-support/icons.tsx";

interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "Active" | "Invited" | "Suspended";
}

const members: Member[] = [
  { id: "ada", name: "Ada Okafor", email: "ada@acme.io", role: "Owner", status: "Active" },
  { id: "grace", name: "Grace Lin", email: "grace@acme.io", role: "Admin", status: "Active" },
  { id: "omar", name: "Omar Haddad", email: "omar@acme.io", role: "Editor", status: "Invited" },
  { id: "lena", name: "Lena Fischer", email: "lena@acme.io", role: "Editor", status: "Active" },
  { id: "silas", name: "Silas Reed", email: "silas@acme.io", role: "Viewer", status: "Suspended" },
  { id: "mona", name: "Mona Castillo", email: "mona@acme.io", role: "Viewer", status: "Active" },
];

const statusVariant = { Active: "success", Invited: "accent", Suspended: "danger" } as const;

const stack = { display: "grid", gap: "1.25rem" };

const page = (title: string, description: string, action: JSX.Element, children: JSX.Element) => (
  <div
    style={{
      "min-block-size": "100dvh",
      padding: "clamp(1rem, 4vw, 2rem)",
      "box-sizing": "border-box",
      background: "var(--culmen-color-bg-canvas)",
      color: "var(--culmen-color-fg-default)",
      "font-family": "var(--culmen-font-family-text)",
    }}
  >
    <div style={{ ...stack, "grid-template-columns": "minmax(0, 1fr)" }}>
      <header
        style={{
          display: "flex",
          "flex-wrap": "wrap",
          gap: "1rem",
          "justify-content": "space-between",
          "align-items": "end",
        }}
      >
        <div>
          <h1 style={{ margin: 0, "font-size": "var(--culmen-font-size-600)" }}>{title}</h1>
          <p style={{ margin: 0, color: "var(--culmen-color-fg-muted)" }}>{description}</p>
        </div>
        {action}
      </header>
      {children}
    </div>
  </div>
);

const meta = {
  title: "Blocks/Data and settings",
  decorators: [withIcons],
  parameters: {
    screenshot: { width: 1024, height: 820 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

const memberFields: FilterField[] = [
  { key: "role", label: "Role", options: ["Owner", "Admin", "Editor", "Viewer"] },
  { key: "status", label: "Status", options: ["Active", "Invited", "Suspended"] },
];

function Members(props: {
  filters?: readonly GridFilter[];
  selection?: readonly string[];
  groupBy?: string;
}) {
  const [query, setQuery] = createSignal("");
  const [filters, setFilters] = createSignal<readonly GridFilter[]>(
    untrack(() => props.filters ?? []),
  );
  const found = createMemo(() => {
    const text = query().trim().toLowerCase();
    return members.filter((member) =>
      [member.name, member.email].some((value) => value.toLowerCase().includes(text)),
    );
  });
  const shown = createMemo(() =>
    found().filter((member) => matchesFilters((key) => member[key as keyof Member], filters())),
  );
  return (
    <DataTable
      caption="Members"
      data={found()}
      filters={filters()}
      groupBy={props.groupBy ?? null}
      getRowId={(member) => member.id}
      rowLabel={(member) => member.name}
      selectable
      columnChoice
      defaultSelection={props.selection ?? []}
      defaultPageSize={6}
      toolbar={
        <div
          style={{
            display: "grid",
            "grid-template-columns": "repeat(auto-fit, minmax(min(16rem, 100%), 1fr))",
            gap: "0.75rem",
            "align-items": "start",
          }}
        >
          <div style={{ "margin-block-start": "calc(-1 * var(--culmen-space-1-5))" }}>
            <InputGroup
              label={<VisuallyHidden>Search members</VisuallyHidden>}
              type="search"
              name="query"
              size="sm"
              placeholder="Name or email"
              start={<Icon icon="search" decorative />}
              value={query()}
              onValueChange={setQuery}
            />
          </div>
          <FilterBar
            fields={memberFields}
            filters={filters()}
            onFiltersChange={setFilters}
            resultCount={shown().length}
          />
        </div>
      }
      bulkActions={() => (
        <>
          <Button variant="outline" size="sm" startIcon="edit">
            Change role
          </Button>
          <Button variant="outline" size="sm" danger startIcon="delete">
            Remove
          </Button>
        </>
      )}
      columns={[
        { key: "name", header: "Name", sortable: true, hideable: false },
        { key: "email", header: "Email", sortable: true },
        { key: "role", header: "Role" },
        {
          key: "status",
          header: "Status",
          cell: (member) => <Badge variant={statusVariant[member.status]}>{member.status}</Badge>,
        },
        {
          key: "actions",
          header: "Actions",
          align: "end",
          hideable: false,
          cell: (member) => (
            <div style={{ display: "inline-flex", gap: "var(--culmen-space-1)" }}>
              <IconButton icon="edit" size="sm" aria-label={`Edit ${member.name}`} />
              <IconButton icon="delete" size="sm" danger aria-label={`Remove ${member.name}`} />
            </div>
          ),
        },
      ]}
    />
  );
}

const membersPage = (children: JSX.Element) =>
  page(
    "Members",
    "People who can open this workspace.",
    <Button startIcon="person-add">Invite people</Button>,
    children,
  );

export const MembersTable: Story = {
  parameters: { phoneHeight: 896 },
  render: () => membersPage(<Members />),
};

export const MembersFiltered: Story = {
  render: () =>
    membersPage(
      <Members
        filters={[{ key: "role", operator: "is", values: ["Editor", "Viewer"] }]}
        selection={["omar", "mona"]}
      />,
    ),
};

export const MembersByRole: Story = { render: () => membersPage(<Members groupBy="role" />) };

export const SettingsTabs: Story = {
  render: () =>
    page(
      "Settings",
      "Your profile and how we reach you.",
      <Button>Save changes</Button>,
      <Tabs.Root defaultValue="notifications">
        <Tabs.List aria-label="Settings">
          <Tabs.Tab value="profile">Profile</Tabs.Tab>
          <Tabs.Tab value="notifications">Notifications</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="profile">
          <form style={{ ...stack, "max-inline-size": "32rem", "padding-block-start": "1.25rem" }}>
            <TextField label="Display name" name="name" defaultValue="Ada Okafor" />
            <TextArea label="About" name="about" description="Shown on your profile." />
          </form>
        </Tabs.Panel>
        <Tabs.Panel value="notifications">
          <form style={{ ...stack, "max-inline-size": "32rem", "padding-block-start": "1.25rem" }}>
            <Switch name="mentions" defaultChecked>
              Mentions and replies
            </Switch>
            <Switch name="reviews" defaultChecked>
              Review requests
            </Switch>
            <Switch name="product">Product news</Switch>
            <RadioGroup
              label="Email summary"
              description="We only send it when something happened."
              name="summary"
              defaultValue="daily"
              items={[
                { value: "off", label: "Off" },
                { value: "daily", label: "Daily" },
                { value: "weekly", label: "Weekly" },
              ]}
            />
          </form>
        </Tabs.Panel>
      </Tabs.Root>,
    ),
};
