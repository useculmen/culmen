import { createMemo, createSignal, omit, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  isJsonText,
  jsonRows,
  jsonSummary,
  jsonTree,
  jsonViewMessages,
  writeJson,
  keepEqual,
  type ChangeDetails,
  type JsonRow,
  type JsonValue,
} from "@culmen/core";
import { attributed } from "../change.ts";
import { announceCopy, CopyControl } from "../copy-control.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Tree } from "../tree/tree.tsx";

export interface JsonViewProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "aria-label" | "children"
> {
  "aria-label": string;
  value: JsonValue;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (expanded: string[], details: ChangeDetails) => void;
}

const Entry = (props: { row: JsonRow }) => (
  <span class="culmen-json-view__entry" data-kind={props.row.kind}>
    <Show when={props.row.name !== undefined}>
      <span class="culmen-json-view__key" translate="no">
        {props.row.name}
      </span>
      {": "}
    </Show>
    <span class="culmen-json-view__value" translate={isJsonText(props.row) ? undefined : "no"}>
      {props.row.text}
    </span>
    <Show when={props.row.note}>
      {(note) => (
        <>
          {" "}
          <span class="culmen-json-view__note">{note()}</span>
        </>
      )}
    </Show>
  </span>
);

export function JsonView(props: JsonViewProps) {
  const { t } = useMessages(jsonViewMessages);
  const rest = omit(
    props,
    "aria-label",
    "value",
    "expanded",
    "defaultExpanded",
    "onExpandedChange",
    "class",
  );
  const [own, setOwn] = createSignal<string[]>(untrack(() => props.defaultExpanded ?? []));
  const expanded = createMemo(() => props.expanded ?? own());
  const rows = createMemo((last?: JsonRow[]) =>
    keepEqual(last, jsonRows(jsonTree(props.value, { expanded: expanded() }), t)),
  );
  const copy = createMemo(() => {
    const value = props.value;
    return () => writeJson(value);
  });
  const change = (next: string[], details: ChangeDetails) => {
    props.onExpandedChange?.(next, details);
    if (!details.canceled) setOwn(next);
  };
  return (
    <div {...rest} class={["culmen-json-view", props.class]}>
      <div class="culmen-json-view__header">
        <span class="culmen-json-view__summary">{jsonSummary(props.value, t)}</span>
        <CopyControl
          class="culmen-copy-button"
          size="sm"
          value={copy()}
          label={t("jsonView.copy")}
          onStatus={announceCopy}
        />
      </div>
      <Tree.Root
        class="culmen-json-view__tree"
        aria-label={props["aria-label"]}
        mode="none"
        items={rows()}
        expanded={expanded()}
        onExpandedChange={attributed(change)}
        renderLabel={(item) => <Entry row={item as JsonRow} />}
      />
    </div>
  );
}
