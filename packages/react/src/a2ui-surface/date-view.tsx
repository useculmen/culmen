"use client";

import type { ChangeDetails } from "@culmen/core";
import { toA2uiDay, toA2uiTime } from "@culmen/core/adapters/a2ui";
import { DatePicker } from "../date-picker/index.ts";
import { TimeField } from "../time-field/index.ts";
import { fieldText, limits } from "./node.ts";
import type { A2uiRendererProps } from "./types.ts";
import { useValue } from "./use-value.ts";

export function DateView({ node, errors, setValue }: A2uiRendererProps) {
  const [value, change] = useValue({ node, setValue });
  const shared = {
    ...fieldText(node, errors),
    onValueChange: (next: string | null, details: ChangeDetails) => change(next ?? "", details),
  };
  return node.props["enableTime"] === true ? (
    <TimeField {...shared} {...limits(node, toA2uiTime)} value={toA2uiTime(value) ?? null} />
  ) : (
    <DatePicker {...shared} {...limits(node, toA2uiDay)} value={toA2uiDay(value) ?? null} />
  );
}
