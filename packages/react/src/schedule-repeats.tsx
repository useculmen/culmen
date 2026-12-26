"use client";

import { schedulerMessages } from "@culmen/core";
import type { RepeatScope } from "@culmen/core/engines/time";
import { Button } from "./button/button.tsx";
import { useMessages } from "./locale/locale.tsx";
import { ignoreHeldPress } from "./moving.ts";

export { changeEvents } from "@culmen/core/engines/time";

export function RepeatBar({
  title,
  scopes,
  bindFirst,
  onAnswer,
}: {
  title: string;
  scopes: readonly RepeatScope[];
  bindFirst: (element: HTMLButtonElement | null) => void;
  onAnswer: (scope: RepeatScope | null, event: Event) => void;
}) {
  const { t } = useMessages(schedulerMessages);
  const text = t("scheduler.question", { event: title });
  return (
    <div
      className="culmen-scheduler__question"
      role="group"
      aria-label={text}
      onKeyDown={(event) => {
        ignoreHeldPress(event);
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onAnswer(null, event.nativeEvent);
      }}
    >
      <span className="culmen-scheduler__message">{text}</span>
      {scopes.map((scope, index) => (
        <Button
          key={scope}
          size="sm"
          variant="outline"
          ref={index === 0 ? bindFirst : undefined}
          onClick={({ nativeEvent }) => onAnswer(scope, nativeEvent)}
        >
          {t(`scheduler.${scope}`)}
        </Button>
      ))}
      <Button size="sm" variant="ghost" onClick={({ nativeEvent }) => onAnswer(null, nativeEvent)}>
        {t("scheduler.leave")}
      </Button>
    </div>
  );
}
