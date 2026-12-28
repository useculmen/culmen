import "@culmen/css/notification-settings.css";
import {
  longNotificationTopics,
  longNotificationWays,
  notificationTopics,
  notificationWays,
  withChoice,
} from "@culmen/conformance/samples/notification-settings";
import spec from "@culmen/core/specs/notification-settings";
import { createSignal, onSettled, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { NotificationSettings, type NotificationSettingsProps } from "./notification-settings.tsx";

function Editable(props: NotificationSettingsProps & { width?: string; press?: string }) {
  const [topics, setTopics] = createSignal(untrack(() => props.topics));
  let root!: HTMLDivElement;
  onSettled(() => {
    const { press } = props;
    if (!press) return;
    const timer = setTimeout(() => root.querySelector<HTMLElement>(press)!.click());
    return () => clearTimeout(timer);
  });
  return (
    <div ref={root} style={{ "inline-size": `min(${props.width ?? "40rem"}, 100vw - 2rem)` }}>
      <NotificationSettings
        label={props.label}
        ways={props.ways}
        topics={topics()}
        onChoiceChange={
          props.onChoiceChange ??
          (async (change) => {
            await new Promise((resolve) => setTimeout(resolve, 400));
            setTopics((all) => withChoice(all, change));
          })
        }
      />
    </div>
  );
}

const meta = {
  title: "Components/Forms/NotificationSettings",
  component: NotificationSettings,
  parameters: { spec, screenshot: { width: 720, height: 640 } },
  args: {
    label: "Notifications",
    ways: notificationWays,
    topics: notificationTopics.slice(0, 3),
  },
  render: (args) => <Editable {...args} />,
} satisfies Meta<typeof NotificationSettings>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Topics: Story = {};

export const FixedAndUnavailable: Story = { args: { topics: notificationTopics } };

export const FourWays: Story = {
  args: { ways: longNotificationWays, topics: longNotificationTopics },
};

export const ChangeRefused: Story = {
  args: {
    onChoiceChange: async () => ({ error: "Push is off for your organization." }),
  },
  render: (args) => <Editable {...args} press=".culmen-notification-settings__way + * + * input" />,
  parameters: { ready: ".culmen-notification-settings__problem" },
};

export const NarrowSpace: Story = {
  args: { topics: notificationTopics },
  render: (args) => <Editable {...args} width="20rem" />,
};

const width = { "inline-size": "min(40rem, 100vw - 2rem)" };

export const ReadOnly: Story = {
  args: { topics: notificationTopics.slice(1) },
  render: (args) => (
    <div style={width}>
      <NotificationSettings {...args} />
    </div>
  ),
};

export const Loading: Story = {
  args: { topics: [], status: "running" },
  render: (args) => (
    <div style={width}>
      <NotificationSettings {...args} />
    </div>
  ),
};
