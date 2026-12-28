import "@culmen/css/access-list.css";
import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/data-table.css";
import "@culmen/css/dialog.css";
import "@culmen/css/field.css";
import "@culmen/css/filter-bar.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/input-group.css";
import "@culmen/css/notification-settings.css";
import "@culmen/css/pagination.css";
import "@culmen/css/radio-group.css";
import "@culmen/css/table.css";
import "@culmen/css/tabs.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import "@culmen/css/visually-hidden.css";
import {
  memberAccess,
  memberFields,
  memberRoles,
  members,
  statusVariant,
  type Member,
} from "@culmen/conformance/samples/admin";
import { withInvited, without, withRole } from "@culmen/conformance/samples/access-list";
import {
  notificationTopics,
  notificationWays,
  withChoice,
} from "@culmen/conformance/samples/notification-settings";
import { matchesFilters, type GridFilter } from "@culmen/core/filter";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AccessList } from "../access-list/access-list.tsx";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { DataTable } from "../data-table/data-table.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { NotificationSettings } from "../notification-settings/notification-settings.tsx";
import { RadioGroup } from "../radio-group/radio-group.tsx";
import { Tabs } from "../tabs/tabs.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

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
  parameters: {
    screenshot: { width: 1024, height: 820 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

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

function InvitePeople(props: { open?: boolean }) {
  const [entries, setEntries] = createSignal(memberAccess);
  return (
    <Dialog.Root defaultOpen={props.open ?? false}>
      <Dialog.Trigger>
        <Icon icon="person-add" size="sm" decorative /> Invite people
      </Dialog.Trigger>
      <Dialog.Content size="lg">
        <Dialog.Title>People in this workspace</Dialog.Title>
        <Dialog.Body>
          <AccessList
            label="People in this workspace"
            entries={entries()}
            roles={memberRoles}
            ownerRole="Owner"
            domains={["acme.io"]}
            onInvite={(invitation) => {
              setEntries((all) => withInvited(all, invitation));
            }}
            onRoleChange={(id, role) => {
              setEntries((all) => withRole(all, id, role));
            }}
            onRemove={(id) => {
              setEntries((all) => without(all, id));
            }}
            onResend={() => {}}
          />
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
}

const membersPage = (children: JSX.Element, isInviting = false) =>
  page(
    "Members",
    "People who can open this workspace.",
    <InvitePeople open={isInviting} />,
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

export const InviteMembers: Story = { render: () => membersPage(<Members />, true) };

function Notifications() {
  const [topics, setTopics] = createSignal(notificationTopics);
  return (
    <NotificationSettings
      label="Notifications"
      headingLevel={2}
      ways={notificationWays}
      topics={topics()}
      onChoiceChange={(change) => {
        setTopics((all) => withChoice(all, change));
      }}
    />
  );
}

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
            <Notifications />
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
