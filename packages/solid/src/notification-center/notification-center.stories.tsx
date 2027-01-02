import "@culmen/css/notification-center.css";
import {
  manyNotifications,
  newNotifications,
  notifications,
} from "@culmen/conformance/samples/notifications";
import type { NotificationItem } from "@culmen/core/engines/notifications";
import spec from "@culmen/core/specs/notification-center";
import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { NotificationCenter } from "./notification-center.tsx";

const serverOf = (first: readonly NotificationItem[]) => {
  const [items, setItems] = createSignal(first);
  const change = (id: string, next: Partial<NotificationItem>) =>
    setItems((all) => all.map((item) => (item.id === id ? { ...item, ...next } : item)));
  return {
    items,
    add: (more: readonly NotificationItem[]) =>
      setItems((all) => [...more.filter(({ id }) => all.every((item) => item.id !== id)), ...all]),
    onReadChange: (id: string, isUnread: boolean) => void change(id, { unread: isUnread }),
    onReadAll: (newest: string) =>
      void setItems((all) => {
        const at = all.findIndex(({ id }) => id === newest);
        return all.map((item, index) => (index < at ? item : { ...item, unread: false }));
      }),
    onAction: (id: string) => void change(id, { actions: [], unread: false }),
  };
};

const refuse = () => Promise.resolve({ error: "You are offline. Nothing was changed." });

function Header(props: { children: JSX.Element }) {
  return (
    <div
      style={{
        display: "flex",
        "justify-content": "flex-end",
        "min-block-size": "38rem",
        "inline-size": "min(28rem, 100vw - 2rem)",
      }}
    >
      {props.children}
    </div>
  );
}

const meta = {
  title: "Components/Feedback/NotificationCenter",
  component: NotificationCenter,
  parameters: { spec },
  args: { items: notifications },
  render: (args) => {
    const server = serverOf(args.items);
    return (
      <Header>
        <NotificationCenter {...server} {...args} items={server.items()} />
      </Header>
    );
  },
} satisfies Meta<typeof NotificationCenter>;

export default meta;

type Story = StoryObj<typeof meta>;

const tall = { screenshot: { width: 480, height: 680 } };

export const Open: Story = {
  args: { defaultOpen: true, settingsHref: "#settings" },
  parameters: tall,
};

export const Closed: Story = {
  args: { items: manyNotifications, unread: 140 },
};

export const Empty: Story = {
  args: { items: [], defaultOpen: true },
  parameters: tall,
};

export const ManyNotifications: Story = {
  args: { items: manyNotifications, defaultOpen: true, hasMore: true, onLoadMore: () => {} },
  parameters: tall,
};

export const ListInPage: Story = {
  render: () => {
    const server = serverOf(notifications);
    return (
      <div style={{ display: "grid", gap: "1rem", "inline-size": "min(36rem, 100vw - 2rem)" }}>
        <Button
          variant="outline"
          style={{ "justify-self": "start" }}
          onClick={() => server.add(newNotifications)}
        >
          Let two more arrive
        </Button>
        <NotificationCenter.List {...server} items={server.items()} settingsHref="#settings" />
      </div>
    );
  },
};

export const ChangesRefused: Story = {
  render: () => (
    <div style={{ "inline-size": "min(36rem, 100vw - 2rem)" }}>
      <NotificationCenter.List
        items={notifications}
        onReadChange={refuse}
        onReadAll={refuse}
        onAction={refuse}
      />
    </div>
  ),
};

export const LoadFailed: Story = {
  render: () => (
    <div style={{ "inline-size": "min(36rem, 100vw - 2rem)" }}>
      <NotificationCenter.List items={[]} status="failed" onRetry={() => {}} />
    </div>
  ),
};
