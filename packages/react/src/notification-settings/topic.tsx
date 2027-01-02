"use client";

import {
  choiceOf,
  notificationSettingsMessages,
  type NotificationChoiceChange,
  type NotificationTopic,
  type NotificationWay,
  type RunningChange,
} from "@culmen/core/engines/notifications";
import { useId } from "react";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { useMessages } from "../locale/locale.tsx";

export type TopicChanges = Readonly<Record<string, RunningChange<boolean> | undefined>>;

export interface TopicProps {
  topic: NotificationTopic;
  ways: readonly NotificationWay[];
  changes: TopicChanges | undefined;
  canChange: boolean;
  onPress: (change: NotificationChoiceChange, event: Event | undefined) => void;
}

const unique = (texts: readonly (string | undefined)[]) => [
  ...new Set(texts.filter((text) => !!text)),
];

export function Topic({ topic, ways, changes, canChange, onPress }: TopicProps) {
  const { t } = useMessages(notificationSettingsMessages);
  const id = useId();
  const cells = ways.map(({ value, label }) => {
    const change = changes?.[value];
    const choice = choiceOf(topic, value);
    return {
      value,
      label,
      choice,
      isOn: change?.value ?? choice?.isOn,
      isRunning: change?.isRunning,
      problem: change?.refusal && (change.refusal.message || t("notificationSettings.notSaved")),
    };
  });
  const reasons = unique(cells.map(({ choice }) => choice?.fixed));
  const problems = unique(cells.map(({ problem }) => problem));
  return (
    <li
      className="culmen-notification-settings__topic"
      aria-busy={cells.some(({ isRunning }) => isRunning) ? true : undefined}
    >
      <div
        className="culmen-notification-settings__row"
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={topic.description ? `${id}-description` : undefined}
      >
        <div className="culmen-notification-settings__text">
          <span className="culmen-notification-settings__label" id={`${id}-label`}>
            {topic.label}
          </span>
          {topic.description && (
            <span className="culmen-notification-settings__description" id={`${id}-description`}>
              {topic.description}
            </span>
          )}
        </div>
        {cells.map(({ value, label, choice, isOn, problem }) => {
          if (!choice)
            return (
              <span key={value} className="culmen-notification-settings__none" aria-hidden="true">
                –
              </span>
            );
          const { fixed } = choice;
          const isLocked = !canChange || fixed !== undefined;
          const describedBy = [
            fixed && `${id}-reason-${reasons.indexOf(fixed)}`,
            problem && `${id}-problem-${problems.indexOf(problem)}`,
          ];
          return (
            <Checkbox
              key={value}
              className="culmen-notification-settings__way"
              checked={isOn ?? false}
              aria-disabled={isLocked ? true : undefined}
              aria-describedby={describedBy.filter(Boolean).join(" ") || undefined}
              onCheckedChange={(next, { event }) => {
                if (!isLocked) onPress({ topic: topic.id, way: value, isOn: next }, event);
              }}
            >
              {label}
            </Checkbox>
          );
        })}
        {reasons.map((reason, index) => (
          <p
            key={index}
            className="culmen-notification-settings__reason"
            id={`${id}-reason-${index}`}
          >
            {reason}
          </p>
        ))}
        {problems.map((problem, index) => (
          <p
            key={index}
            className="culmen-notification-settings__problem"
            id={`${id}-problem-${index}`}
          >
            {problem}
          </p>
        ))}
      </div>
    </li>
  );
}
