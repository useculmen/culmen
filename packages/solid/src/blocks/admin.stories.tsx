import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/data-table.css";
import "@culmen/css/field.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/input-group.css";
import "@culmen/css/native-select.css";
import "@culmen/css/pagination.css";
import "@culmen/css/radio-group.css";
import "@culmen/css/switch.css";
import "@culmen/css/table.css";
import "@culmen/css/tabs.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { DataTable } from "../data-table/data-table.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { RadioGroup } from "../radio-group/radio-group.tsx";
import { Switch } from "../switch/switch.tsx";
import { Tabs } from "../tabs/tabs.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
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
      "inline-size": "60rem",
      "block-size": "42rem",
      padding: "2rem",
      "box-sizing": "border-box",
      background: "var(--culmen-color-bg-canvas)",
      color: "var(--culmen-color-fg-default)",
      "font-family": "var(--culmen-font-family-text)",
    }}
  >
    <div style={stack}>
      <header style={{ display: "flex", "justify-content": "space-between", "align-items": "end" }}>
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
    screenshot: { width: 1024, height: 700 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const MembersTable: Story = {
  render: () =>
    page(
      "Members",
      "People who can open this workspace.",
      <Button startIcon="user-add">Invite people</Button>,
      <>
        <div
          style={{
            display: "grid",
            "grid-template-columns": "1fr 12rem",
            gap: "1rem",
            "align-items": "end",
          }}
        >
          <InputGroup
            label="Search members"
            type="search"
            name="query"
            start={<Icon name="search" decorative />}
          />
          <NativeSelect
            label="Role"
            name="role"
            defaultValue="Any role"
            items={["Any role", "Owner", "Admin", "Editor", "Viewer"]}
          />
        </div>
        <DataTable
          caption="Members"
          data={members}
          getRowId={(member) => member.id}
          rowLabel={(member) => member.name}
          selectable
          defaultPageSize={5}
          columns={[
            { key: "name", header: "Name", sortable: true },
            { key: "email", header: "Email", sortable: true },
            { key: "role", header: "Role" },
            {
              key: "status",
              header: "Status",
              cell: (member) => (
                <Badge variant={statusVariant[member.status]}>{member.status}</Badge>
              ),
            },
            {
              key: "actions",
              header: "Actions",
              align: "end",
              cell: (member) => (
                <div style={{ display: "inline-flex", gap: "var(--culmen-space-1)" }}>
                  <IconButton icon="edit" size="sm" aria-label={`Edit ${member.name}`} />
                  <IconButton icon="delete" size="sm" danger aria-label={`Remove ${member.name}`} />
                </div>
              ),
            },
          ]}
        />
      </>,
    ),
};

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
