import { createSignal, Show } from "solid-js";
import { ActionMenu } from "../menu/action-menu.tsx";
import type { ColumnArrangement } from "./column-arrangement.ts";

export function ColumnLabel(props: { text: string; wrapped: boolean }) {
  return (
    <Show when={props.wrapped} fallback={props.text}>
      <span class="culmen-data-table__label">{props.text}</span>
    </Show>
  );
}

export interface ColumnToolsProps {
  id: string;
  header: string;
  arrangement: Pick<
    ColumnArrangement,
    "items" | "optionsLabel" | "canResize" | "startResize" | "resetWidth"
  >;
}

export function ColumnTools(props: ColumnToolsProps) {
  const [rtl, setRtl] = createSignal(false);
  const readDirection = (event: Event) =>
    setRtl(getComputedStyle(event.currentTarget as Element).direction === "rtl");
  return (
    <>
      <Show when={props.arrangement.items(props.id).length > 0}>
        <ActionMenu
          class="culmen-data-table__column-options"
          aria-label={props.arrangement.optionsLabel(props.header)}
          items={props.arrangement.items(props.id, rtl())}
          onPointerDown={readDirection}
          onFocusIn={readDirection}
        />
      </Show>
      <Show when={props.arrangement.canResize(props.id)}>
        <span
          class="culmen-data-table__resize"
          aria-hidden="true"
          onPointerDown={(event) =>
            props.arrangement.startResize(props.id, event.currentTarget, event)
          }
          onDblClick={(event) => props.arrangement.resetWidth(props.id, event)}
        />
      </Show>
    </>
  );
}
