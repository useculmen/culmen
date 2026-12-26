import "@culmen/css/access-list.css";
import {
  documentEntries,
  documentGeneral,
  documentLink,
  documentRoles,
  teamEntries,
  teamRoles,
  withInvited,
  without,
  withRole,
} from "@culmen/conformance/samples/access-list";
import spec from "@culmen/core/specs/access-list";
import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AccessList } from "./access-list.tsx";
import type { AccessListProps } from "./types.ts";

function Editable(props: AccessListProps) {
  const [entries, setEntries] = useState(props.entries);
  return (
    <div style={{ inlineSize: "min(36rem, 100vw - 2rem)" }}>
      <AccessList
        {...props}
        entries={entries}
        onInvite={
          props.onInvite ??
          ((invitation) => {
            setEntries((all) => withInvited(all, invitation));
          })
        }
        onRoleChange={
          props.onRoleChange ??
          ((id, role) => {
            setEntries((all) => withRole(all, id, role));
          })
        }
        onRemove={(id) => {
          setEntries((all) => without(all, id));
        }}
        onResend={() => {}}
      />
    </div>
  );
}

const changeFirstRole = (root: HTMLElement) => {
  const select = root.querySelector<HTMLSelectElement>(".culmen-access-list__role select")!;
  select.value = "viewer";
  select.dispatchEvent(new Event("change", { bubbles: true }));
};

function Refused(props: AccessListProps) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => changeFirstRole(root.current!));
    return () => clearTimeout(timer);
  }, []);
  return (
    <div ref={root}>
      <Editable {...props} />
    </div>
  );
}

const meta = {
  title: "Components/Forms/AccessList",
  component: AccessList,
  parameters: { spec },
  args: {
    label: "People in Acme",
    entries: teamEntries,
    roles: teamRoles,
    ownerRole: "owner",
    domains: ["acme.io"],
  },
  render: (args) => <Editable {...args} />,
} satisfies Meta<typeof AccessList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TeamMembers: Story = { parameters: { phoneHeight: 896 } };

export const ShareOneItem: Story = {
  args: {
    label: "People on Launch plan",
    entries: documentEntries,
    roles: documentRoles,
    general: documentGeneral,
    onGeneralChange: () => {},
    link: documentLink,
  },
};

export const InviteProblems: Story = {
  args: {
    defaultEmails: ["mia@acme.io", "lena@acme.io", "omar@acme.io", "silas@acme", "kim@other.org"],
  },
};

export const ChangeRefused: Story = {
  parameters: { ready: ".culmen-access-list__problem" },
  args: {
    onRoleChange: () => ({ error: "Only an owner can change roles." }),
  },
  render: (args) => <Refused {...args} />,
};

const width = { inlineSize: "min(36rem, 100vw - 2rem)" };

export const ReadOnly: Story = {
  args: { general: { ...documentGeneral, value: "company" } },
  render: (args) => (
    <div style={width}>
      <AccessList {...args} />
    </div>
  ),
};

export const Loading: Story = {
  args: { entries: [], status: "running" },
  render: (args) => (
    <div style={width}>
      <AccessList {...args} />
    </div>
  ),
};
