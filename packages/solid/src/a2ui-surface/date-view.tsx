import { Show } from "solid-js";
import type { ChangeDetails } from "@culmen/core";
import { toA2uiDay, toA2uiTime } from "@culmen/core/adapters/a2ui";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { TimeField } from "../time-field/time-field.tsx";
import { fieldLabel, help, limits } from "./node.ts";
import type { A2uiRendererProps } from "./surface.tsx";

export function DateView(props: A2uiRendererProps) {
  const shared = () => ({
    label: fieldLabel(props.node),
    invalid: props.errors.length > 0,
    error: props.errors[0],
    ...help(props.node),
    onValueChange: (value: string | null, details: ChangeDetails) =>
      props.setValue("value", value ?? "", details),
  });
  return (
    <Show
      when={props.node.props["enableTime"] === true}
      fallback={
        <DatePicker
          {...shared()}
          {...limits(props.node, toA2uiDay)}
          value={toA2uiDay(props.node.props["value"]) ?? null}
        />
      }
    >
      <TimeField
        {...shared()}
        {...limits(props.node, toA2uiTime)}
        value={toA2uiTime(props.node.props["value"]) ?? null}
      />
    </Show>
  );
}
