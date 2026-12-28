import { createEffect, createMemo, createUniqueId, For, merge, omit, Show } from "solid-js";
import { announce, keepEqual, type ChangeDetails, type LoadStatus } from "@culmen/core";
import type { Operator } from "@culmen/core/engines/bridge";
import {
  canceled,
  choiceKey,
  choiceKeys,
  createChanges,
  notificationSettingsMessages,
  notificationSettingsOffers,
  topicGroups,
  type NotificationAnswer,
  type NotificationChoiceChange,
  type NotificationTopic,
  type NotificationWay,
} from "@culmen/core/engines/notifications";
import { changeFrom } from "../change.ts";
import { Heading } from "../heading/heading.tsx";
import { LoadState, type LoadStateProps } from "../load-state/load-state.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createStoreSignal } from "../store-signal/store-signal.ts";
import { Topic } from "./topic.tsx";

export interface NotificationSettingsProps extends Omit<
  LoadStateProps,
  "status" | "empty" | "filtered" | "emptyState" | "placeholder" | "onClear" | "children"
> {
  ways: readonly NotificationWay[];
  topics: readonly NotificationTopic[];
  status?: LoadStatus | undefined;
  onChoiceChange?:
    | ((
        change: NotificationChoiceChange,
        details: ChangeDetails<"choice-press">,
      ) => NotificationAnswer)
    | undefined;
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
}

export function NotificationSettings(props: NotificationSettingsProps) {
  const { t } = useMessages(notificationSettingsMessages);
  const prefix = createUniqueId();
  let root!: HTMLDivElement;
  const attached = merge(props, {
    get ref() {
      return [props.ref, (element: HTMLDivElement) => (root = element)];
    },
  });
  const rest = omit(
    attached,
    "ways",
    "topics",
    "status",
    "onChoiceChange",
    "operator",
    "actionNoun",
    "headingLevel",
    "class",
  );
  const headingLevel = () => props.headingLevel ?? 3;
  const ways = createMemo<readonly NotificationWay[]>((last) => keepEqual(last, [...props.ways]));
  const topics = createMemo<readonly NotificationTopic[]>((last) =>
    keepEqual(last, [...props.topics]),
  );
  const groups = createMemo(() => topicGroups(topics()));

  const changes = createChanges<boolean>(({ message }) => {
    if (!root.isConnected) return;
    announce(message || t("notificationSettings.notSaved"), {
      from: root,
      priority: "now",
      level: "brief",
    });
  });
  const running = createStoreSignal(changes.subscribe, changes.read);

  createEffect(
    () => choiceKeys(topics()),
    (keys) => changes.keepOnly(keys),
  );

  createEffect(
    () => ({ operator: props.operator, label: props.label, noun: props.actionNoun }),
    ({ operator, label, noun }) =>
      operator?.offer(
        notificationSettingsOffers(
          label,
          () => ({
            ways: ways(),
            topics: topics(),
            status: props.status,
            changes: changes.read(),
          }),
          noun,
        ),
      ),
  );

  const sendLater = (change: NotificationChoiceChange, event: Event | undefined) => () => {
    const details = changeFrom("choice-press", event);
    const answer = props.onChoiceChange?.(change, details);
    return details.canceled ? canceled : answer;
  };
  const press = (change: NotificationChoiceChange, event: Event | undefined) =>
    void changes.run(choiceKey(change.topic, change.way), change.isOn, sendLater(change, event));

  return (
    <LoadState
      {...rest}
      class={["culmen-notification-settings", props.class]}
      status={props.status ?? "done"}
      empty={topics().length === 0}
      headingLevel={headingLevel()}
      emptyState={
        <p class="culmen-notification-settings__empty">{t("notificationSettings.empty")}</p>
      }
    >
      <div class="culmen-notification-settings__header" aria-hidden="true">
        <For each={ways()} keyed={({ value }) => value}>
          {(way) => <span class="culmen-notification-settings__column">{way().label}</span>}
        </For>
      </div>
      <For each={groups()} keyed={({ key }) => key}>
        {(group) => {
          const headingId = () => (group().label ? `${prefix}-${group().key}` : undefined);
          return (
            <div class="culmen-notification-settings__group">
              <Show when={group().label}>
                <Heading
                  class="culmen-notification-settings__heading"
                  id={headingId()}
                  level={headingLevel()}
                  size="sm"
                >
                  {group().label}
                </Heading>
              </Show>
              <ul
                class="culmen-notification-settings__list"
                role="list"
                aria-labelledby={headingId()}
              >
                <For each={group().topics} keyed={({ id }) => id}>
                  {(topic) => (
                    <Topic
                      topic={topic()}
                      ways={ways()}
                      changes={running()}
                      canChange={props.onChoiceChange !== undefined}
                      onPress={press}
                    />
                  )}
                </For>
              </ul>
            </div>
          );
        }}
      </For>
    </LoadState>
  );
}
