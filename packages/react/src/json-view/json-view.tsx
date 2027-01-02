"use client";

import {
  isJsonText,
  jsonRows,
  jsonSummary,
  jsonTree,
  jsonViewMessages,
  writeJson,
  type JsonRow,
} from "@culmen/core";
import { memo, useState } from "react";
import { classes } from "../classes.ts";
import { announceCopy, CopyControl } from "../copy-control.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Root } from "../tree/tree.tsx";
import type { TreeItemData } from "../tree/types.ts";
import type { JsonViewProps } from "./types.ts";

const Entry = memo(function Entry({
  kind,
  name,
  text,
  note,
  isText,
}: {
  kind: JsonRow["kind"];
  name: string | undefined;
  text: string;
  note: string | undefined;
  isText: boolean;
}) {
  return (
    <span className="culmen-json-view__entry" data-kind={kind}>
      {name !== undefined && (
        <>
          <span className="culmen-json-view__key" translate="no">
            {name}
          </span>
          {": "}
        </>
      )}
      <span className="culmen-json-view__value" translate={isText ? undefined : "no"}>
        {text}
      </span>
      {note && (
        <>
          {" "}
          <span className="culmen-json-view__note">{note}</span>
        </>
      )}
    </span>
  );
});

const drawEntry = (item: TreeItemData) => {
  const { kind, name, text, note } = item as JsonRow;
  return (
    <Entry kind={kind} name={name} text={text} note={note} isText={isJsonText(item as JsonRow)} />
  );
};

export function JsonView({
  "aria-label": label,
  value,
  expanded: given,
  defaultExpanded = [],
  onExpandedChange,
  className,
  ...rest
}: JsonViewProps) {
  const { t } = useMessages(jsonViewMessages);
  const [own, setOwn] = useState(defaultExpanded);
  const expanded = given ?? own;
  const rows = jsonRows(jsonTree(value, { expanded }), t);
  return (
    <div {...rest} className={classes("culmen-json-view", className)}>
      <div className="culmen-json-view__header">
        <span className="culmen-json-view__summary">{jsonSummary(value, t)}</span>
        <CopyControl
          className="culmen-copy-button"
          size="sm"
          value={() => writeJson(value)}
          label={t("jsonView.copy")}
          onStatus={announceCopy}
        />
      </div>
      <Root<"none">
        className="culmen-json-view__tree"
        aria-label={label}
        mode="none"
        items={rows}
        expanded={expanded}
        onExpandedChange={(next, details) => {
          onExpandedChange?.(next, details);
          if (!details.canceled) setOwn(next);
        }}
        renderLabel={drawEntry}
      />
    </div>
  );
}
