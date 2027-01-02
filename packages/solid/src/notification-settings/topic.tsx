import { createMemo, createUniqueId, For, Show } from "solid-js";
import {
  choiceKey,
  choiceOf,
  notificationSettingsMessages,
  type NotificationChoiceChange,
  type NotificationTopic,
  type NotificationWay,
  type RunningChange,
} from "@culmen/core/engines/notifications";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface TopicProps {
  topic: NotificationTopic;
  ways: readonly NotificationWay[];
  changes: ReadonlyMap<string, RunningChange<boolean>>;
  canChange: boolean;
  onPress: (change: NotificationChoiceChange, event: Event | undefined) => void;
}

const unique = (texts: readonly (string | undefined)[]) => [
  ...new Set(texts.filter((text) => !!text)),
];

export function Topic(props: TopicProps) {
  const { t } = useMessages(notificationSettingsMessages);
  const id = createUniqueId();
  const changeOf = (way: string) => props.changes.get(choiceKey(props.topic.id, way));
  const fixedOf = (way: string) => choiceOf(props.topic, way)?.fixed;
  const problemOf = (way: string) => {
    const refusal = changeOf(way)?.refusal;
    return refusal && (refusal.message || t("notificationSettings.notSaved"));
  };
  const reasons = createMemo(() => unique(props.ways.map(({ value }) => fixedOf(value))));
  const problems = createMemo(() => unique(props.ways.map(({ value }) => problemOf(value))));
  const isBusy = () => props.ways.some(({ value }) => changeOf(value)?.isRunning);
  const describedBy = (way: string) => {
    const fixed = fixedOf(way);
    const problem = problemOf(way);
    return (
      [
        fixed && `${id}-reason-${reasons().indexOf(fixed)}`,
        problem && `${id}-problem-${problems().indexOf(problem)}`,
      ]
        .filter(Boolean)
        .join(" ") || undefined
    );
  };
  return (
    <li class="culmen-notification-settings__topic" aria-busy={isBusy() ? "true" : undefined}>
      <div
        class="culmen-notification-settings__row"
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={props.topic.description ? `${id}-description` : undefined}
      >
        <div class="culmen-notification-settings__text">
          <span class="culmen-notification-settings__label" id={`${id}-label`}>
            {props.topic.label}
          </span>
          <Show when={props.topic.description}>
            <span class="culmen-notification-settings__description" id={`${id}-description`}>
              {props.topic.description}
            </span>
          </Show>
        </div>
        <For each={props.ways} keyed={({ value }) => value}>
          {(way) => {
            const choice = () => choiceOf(props.topic, way().value);
            const isLocked = () => !props.canChange || choice()?.fixed !== undefined;
            return (
              <Show
                when={choice()}
                fallback={
                  <span class="culmen-notification-settings__none" aria-hidden="true">
                    –
                  </span>
                }
              >
                {(given) => (
                  <Checkbox
                    class="culmen-notification-settings__way"
                    checked={changeOf(way().value)?.value ?? given().isOn}
                    aria-disabled={isLocked() ? "true" : undefined}
                    aria-describedby={describedBy(way().value)}
                    onCheckedChange={(isOn, { event }) => {
                      if (!isLocked())
                        props.onPress({ topic: props.topic.id, way: way().value, isOn }, event);
                    }}
                  >
                    {way().label}
                  </Checkbox>
                )}
              </Show>
            );
          }}
        </For>
        <For each={reasons()} keyed={false}>
          {(reason, index) => (
            <p class="culmen-notification-settings__reason" id={`${id}-reason-${index}`}>
              {reason()}
            </p>
          )}
        </For>
        <For each={problems()} keyed={false}>
          {(problem, index) => (
            <p class="culmen-notification-settings__problem" id={`${id}-problem-${index}`}>
              {problem()}
            </p>
          )}
        </For>
      </div>
    </li>
  );
}
