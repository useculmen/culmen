"use client";

import { announce } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  canceled,
  choiceKey,
  choiceKeys,
  createChanges,
  notificationSettingsMessages,
  notificationSettingsOffers,
  topicGroups,
  type NotificationChoiceChange,
  type NotificationTopic,
  type NotificationWay,
  type Refusal,
} from "@culmen/core/engines/notifications";
import {
  memo,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { classes } from "../classes.ts";
import { Heading } from "../heading/heading.tsx";
import { LoadState } from "../load-state/load-state.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useKept, useKeptCallback } from "../use-kept.ts";
import { Topic } from "./topic.tsx";
import type { NotificationSettingsProps } from "./types.ts";

const KeptTopic = memo(Topic);

export function NotificationSettings({
  label,
  ways: givenWays,
  topics: givenTopics,
  status = "done",
  onChoiceChange,
  operator,
  actionNoun,
  headingLevel = 3,
  className,
  ref,
  ...rest
}: NotificationSettingsProps) {
  const { t } = useMessages(notificationSettingsMessages);
  const prefix = useId();
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const ways: readonly NotificationWay[] = useKept(givenWays);
  const topics: readonly NotificationTopic[] = useKept(givenTopics);

  const sayRefusal = useKeptCallback(({ message }: Refusal) => {
    if (!root.current) return;
    announce(message || t("notificationSettings.notSaved"), {
      from: root.current,
      priority: "now",
      level: "brief",
    });
  });
  const [changes] = useState(() => createChanges<boolean>(sayRefusal));
  const running = useSyncExternalStore(changes.subscribe, changes.read, changes.read);
  const changesOf = useKept(
    Object.fromEntries(
      topics.map(({ id, choices }) => [
        id,
        Object.fromEntries(choices.map(({ way }) => [way, running.get(choiceKey(id, way))])),
      ]),
    ),
  );

  useLayoutEffect(() => changes.keepOnly(choiceKeys(topics)), [changes, topics]);

  const read = useEffectEvent(() => ({ ways, topics, status, changes: changes.read() }));
  useEffect(
    () => operator?.offer(notificationSettingsOffers(label, () => read(), actionNoun)),
    [operator, label, actionNoun],
  );

  const latest = useRef(onChoiceChange);
  useLayoutEffect(() => {
    latest.current = onChoiceChange;
  });
  const press = useKeptCallback(
    (change: NotificationChoiceChange, event: Event | undefined) =>
      void changes.run(choiceKey(change.topic, change.way), change.isOn, () => {
        const details = changeFrom("choice-press", event);
        const answer = latest.current?.(change, details);
        return details.canceled ? canceled : answer;
      }),
  );

  return (
    <LoadState
      {...rest}
      ref={attach}
      className={classes("culmen-notification-settings", className)}
      label={label}
      status={status}
      empty={topics.length === 0}
      headingLevel={headingLevel}
      emptyState={
        <p className="culmen-notification-settings__empty">{t("notificationSettings.empty")}</p>
      }
    >
      <div className="culmen-notification-settings__header" aria-hidden="true">
        {ways.map(({ value, label: way }) => (
          <span key={value} className="culmen-notification-settings__column">
            {way}
          </span>
        ))}
      </div>
      {topicGroups(topics).map(({ key, label: group, topics: grouped }) => (
        <div key={key} className="culmen-notification-settings__group">
          {group && (
            <Heading
              className="culmen-notification-settings__heading"
              id={`${prefix}-${key}`}
              level={headingLevel}
              size="sm"
            >
              {group}
            </Heading>
          )}
          <ul
            className="culmen-notification-settings__list"
            role="list"
            aria-labelledby={group ? `${prefix}-${key}` : undefined}
          >
            {grouped.map((topic) => (
              <KeptTopic
                key={topic.id}
                topic={topic}
                ways={ways}
                changes={changesOf[topic.id]}
                canChange={onChoiceChange !== undefined}
                onPress={press}
              />
            ))}
          </ul>
        </div>
      ))}
    </LoadState>
  );
}
