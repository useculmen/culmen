import { schedulerMessages } from "@culmen/core";
import type { RepeatScope } from "@culmen/core/engines/time";
import { For, untrack } from "solid-js";
import { Button } from "./button/button.tsx";
import { useMessages } from "./locale/locale.tsx";
import { ignoreHeldPress } from "./moving.ts";

export { changeEvents } from "@culmen/core/engines/time";

export function RepeatBar(props: {
  title: string;
  scopes: readonly RepeatScope[];
  bindFirst: (element: HTMLButtonElement) => void;
  onAnswer: (scope: RepeatScope | null, event: Event) => void;
}) {
  const { t } = useMessages(schedulerMessages);
  const text = () => t("scheduler.question", { event: props.title });
  return (
    <div
      class="culmen-scheduler__question"
      role="group"
      aria-label={text()}
      onKeyDown={(event) => {
        ignoreHeldPress(event);
        if (event.key !== "Escape") return;
        event.stopPropagation();
        props.onAnswer(null, event);
      }}
    >
      <span class="culmen-scheduler__message">{text()}</span>
      <For each={props.scopes}>
        {(scope, index) => (
          <Button
            size="sm"
            variant="outline"
            ref={(element: HTMLButtonElement) => {
              if (untrack(index) === 0) props.bindFirst(element);
            }}
            onClick={(event) => props.onAnswer(scope, event)}
          >
            {t(`scheduler.${scope}`)}
          </Button>
        )}
      </For>
      <Button size="sm" variant="ghost" onClick={(event) => props.onAnswer(null, event)}>
        {t("scheduler.leave")}
      </Button>
    </div>
  );
}
