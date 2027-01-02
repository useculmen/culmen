import { createMemo, createUniqueId, For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import {
  timelineSections,
  type TimelineEvent as TimelineEventData,
} from "@culmen/core/engines/time";
import type spec from "@culmen/core/specs/timeline";
import { useMessages } from "../locale/locale.tsx";

type TimelineSpecProps = SpecProps<typeof spec>;

export interface TimelineEvent extends Omit<TimelineEventData, "title" | "description"> {
  title: JSX.Element;
  description?: JSX.Element;
}

export interface TimelineProps
  extends
    TimelineSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof TimelineSpecProps | "children"> {
  events: readonly TimelineEvent[];
  timeZone?: string;
}

export function Timeline(props: TimelineProps) {
  const { locale } = useMessages({});
  const prefix = createUniqueId();
  const merged = merge({ groupBy: "day", timeZone: "UTC" } as const, props);
  const rest = omit(merged, "groupBy", "events", "timeZone", "class");
  const sections = createMemo(() =>
    timelineSections(merged.events, {
      groupBy: merged.groupBy,
      timeZone: merged.timeZone,
      locale: locale(),
    }),
  );
  return (
    <div role="group" {...rest} class={["culmen-timeline", merged.class]}>
      <For each={sections()} keyed={(section) => section.key}>
        {(section, index) => {
          const id = () => `${prefix}-${index()}`;
          return (
            <div class="culmen-timeline__group">
              <Show when={section().label}>
                <time class="culmen-timeline__heading" id={id()} datetime={section().dateTime}>
                  {section().label}
                </time>
              </Show>
              <ol
                class="culmen-timeline__events"
                role="list"
                aria-labelledby={section().label ? id() : undefined}
              >
                <For each={section().rows} keyed={(row) => row.event.id}>
                  {(row) => (
                    <li class="culmen-timeline__event" data-tone={row().event.tone ?? "neutral"}>
                      <span class="culmen-timeline__marker" aria-hidden="true" />
                      <span class="culmen-timeline__title">{row().event.title}</span>
                      <Show when={row().label}>
                        <time class="culmen-timeline__time" datetime={row().dateTime}>
                          {row().label}
                        </time>
                      </Show>
                      <Show when={row().event.description}>
                        <span class="culmen-timeline__description">{row().event.description}</span>
                      </Show>
                    </li>
                  )}
                </For>
              </ol>
            </div>
          );
        }}
      </For>
    </div>
  );
}
