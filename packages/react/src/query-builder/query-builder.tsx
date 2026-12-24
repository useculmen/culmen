"use client";

import {
  filterBarMessages,
  filterMessages,
  queryBuilderMessages,
  type ChangeDetails,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  filterFieldOptions,
  filterFieldType,
  filterOperators,
  filterRuleOperators,
  isFilterGroup,
  newFilterRule,
  operatorText,
  removeRule,
  replaceRule,
  ruleAt,
  ruleFocusAfterRemove,
  withOperator,
  type FilterField,
  type FilterGroup,
  type FilterOperator,
  type FilterRule,
  type GridFilter,
  type RulePath,
} from "@culmen/core/filter";
import { addIcon, closeIcon } from "@culmen/icons";
import { memo, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { mergeRefs } from "../refs.ts";
import { Select } from "../select/select.tsx";
import { useSpeaker } from "../speak.ts";
import { TextField } from "../text-field/text-field.tsx";
import { useKept } from "../use-kept.ts";
import type { QueryBuilderProps } from "./types.ts";

const messages = { ...filterMessages, ...filterBarMessages, ...queryBuilderMessages };

const noRules: FilterGroup = { match: "all", rules: [] };

const quietly = () => ({ level: "quiet" }) as const;

const pathOf = (path: string): RulePath => (path === "" ? [] : path.split(".").map(Number));

const under = (path: string, at: number) => (path === "" ? `${at}` : `${path}.${at}`);

interface Actions {
  replace: (path: string, next: FilterRule, details: ChangeDetails) => void;
  match: (path: string, match: FilterGroup["match"], details: ChangeDetails) => void;
  add: (path: string, isGroup: boolean, event: MouseEvent) => void;
  remove: (path: string, isGroup: boolean, event: MouseEvent) => void;
}

function ValueField({
  label,
  type,
  value,
  onWrite,
}: {
  label: string;
  type: "text" | "number" | "date";
  value: string;
  onWrite: (text: string, details: ChangeDetails) => void;
}) {
  const [halfTyped, setHalfTyped] = useState<{ over: string } | null>(null);
  return (
    <TextField
      label={label}
      size="sm"
      type={type}
      step={type === "number" ? "any" : undefined}
      value={halfTyped?.over === value ? "" : value}
      onValueChange={(text, details) => {
        const input = details.event?.target;
        const isUnreadable = input instanceof HTMLInputElement && input.validity.badInput;
        setHalfTyped(isUnreadable ? { over: value } : null);
        if (!isUnreadable) onWrite(text, details);
      }}
    />
  );
}

const Condition = memo(function Condition({
  filter,
  path,
  fields,
  actions,
}: {
  filter: GridFilter;
  path: string;
  fields: readonly FilterField[];
  actions: Actions;
}) {
  const { t } = useMessages(messages);
  const known = fields.find((entry) => entry.key === filter.key);
  const field: FilterField = known ?? { key: filter.key, label: filter.key };
  const type = filterFieldType(field);
  const inputs: readonly ("from" | "to" | "value")[] =
    filter.operator === "between"
      ? ["from", "to"]
      : filterOperators[filter.operator].max === 0
        ? []
        : Array.from({ length: Math.max(filter.values.length, 1) }, () => "value");
  const offered = filterRuleOperators(field);
  const operators = offered.includes(filter.operator) ? offered : [filter.operator, ...offered];
  const operatorLabel = (operator: FilterOperator) => {
    if (type === "choice" && operator === "is") return t("queryBuilder.anyOf");
    if (type === "choice" && operator === "is-not") return t("queryBuilder.noneOf");
    return operatorText(operator, type, t);
  };
  const write = (at: number, text: string, details: ChangeDetails) => {
    if (text === (filter.values[at] ?? "")) return;
    const values = inputs.map((_, index) => (index === at ? text : (filter.values[index] ?? "")));
    actions.replace(path, { ...filter, values }, details);
  };
  return (
    <>
      <NativeSelect
        className="culmen-query-builder__field"
        label={t("queryBuilder.field")}
        size="sm"
        value={filter.key}
        items={(known ? fields : [field, ...fields]).map(({ key, label }) => ({
          value: key,
          label,
        }))}
        onValueChange={(key, details) => {
          const next = fields.find((entry) => entry.key === key);
          if (next) actions.replace(path, newFilterRule(next), details);
        }}
      />
      <NativeSelect
        className="culmen-query-builder__operator"
        label={t("queryBuilder.operator")}
        size="sm"
        value={filter.operator}
        items={operators.map((operator) => ({ value: operator, label: operatorLabel(operator) }))}
        onValueChange={(operator, details) =>
          actions.replace(path, withOperator(filter, operator as FilterOperator, field), details)
        }
      />
      <div className="culmen-query-builder__values">
        {type !== "choice" ? (
          inputs.map((name, at) => (
            <ValueField
              key={at}
              label={t(`filterBar.${name}`)}
              type={type}
              value={filter.values[at] ?? ""}
              onWrite={(text, details) => write(at, text, details)}
            />
          ))
        ) : inputs.length > 0 ? (
          <Select
            label={t("filterBar.value")}
            size="sm"
            multiple
            placeholder={t("queryBuilder.choose")}
            items={filterFieldOptions(field)}
            value={[...filter.values]}
            onValueChange={(values, details) =>
              actions.replace(path, { ...filter, values }, details)
            }
          />
        ) : null}
      </div>
    </>
  );
});

const Remove = memo(function Remove({
  path,
  isGroup,
  actions,
}: {
  path: string;
  isGroup: boolean;
  actions: Actions;
}) {
  const { t } = useMessages(messages);
  return (
    <IconButton
      className="culmen-query-builder__remove"
      icon={closeIcon}
      size="sm"
      aria-label={t(isGroup ? "queryBuilder.removeGroup" : "queryBuilder.removeRule", {
        number: pathOf(path).at(-1)! + 1,
      })}
      onClick={(event) => actions.remove(path, isGroup, event)}
    />
  );
});

const Match = memo(function Match({
  match,
  path,
  actions,
}: {
  match: FilterGroup["match"];
  path: string;
  actions: Actions;
}) {
  const { t } = useMessages(messages);
  return (
    <div className="culmen-query-builder__match">
      <NativeSelect
        label={t("queryBuilder.match")}
        size="sm"
        value={match}
        items={(["all", "any"] as const).map((value) => ({
          value,
          label: t(`queryBuilder.${value}`),
        }))}
        onValueChange={(next, details) =>
          actions.match(path, next as FilterGroup["match"], details)
        }
      />
    </div>
  );
});

const Adds = memo(function Adds({
  path,
  canNest,
  actions,
}: {
  path: string;
  canNest: boolean;
  actions: Actions;
}) {
  const { t } = useMessages(messages);
  return (
    <div className="culmen-query-builder__actions">
      <Button
        className="culmen-query-builder__add"
        variant="ghost"
        size="sm"
        startIcon={addIcon}
        onClick={(event) => actions.add(path, false, event)}
      >
        {t("queryBuilder.addRule")}
      </Button>
      {canNest && (
        <Button
          variant="ghost"
          size="sm"
          startIcon={addIcon}
          onClick={(event) => actions.add(path, true, event)}
        >
          {t("queryBuilder.addGroup")}
        </Button>
      )}
    </div>
  );
});

interface Shared {
  path: string;
  fields: readonly FilterField[];
  maxLevels: number;
  actions: Actions;
}

const Item = memo(function Item({ entry, ...shared }: Shared & { entry: FilterRule }) {
  const { t } = useMessages(messages);
  const { path, fields, actions } = shared;
  const isGroup = isFilterGroup(entry);
  return (
    <li className="culmen-query-builder__item">
      <div
        className={isGroup ? "culmen-query-builder__group" : "culmen-query-builder__rule"}
        role="group"
        aria-label={t(isGroup ? "queryBuilder.group" : "queryBuilder.rule", {
          number: pathOf(path).at(-1)! + 1,
        })}
        data-path={path}
      >
        {isFilterGroup(entry) ? (
          <Group group={entry} {...shared} />
        ) : (
          <>
            <Condition filter={entry} path={path} fields={fields} actions={actions} />
            <Remove path={path} isGroup={false} actions={actions} />
          </>
        )}
      </div>
    </li>
  );
});

const Group = memo(function Group({
  group,
  path,
  fields,
  maxLevels,
  actions,
}: Shared & { group: FilterGroup }) {
  const { t } = useMessages(messages);
  return (
    <>
      <Match match={group.match} path={path} actions={actions} />
      {path !== "" && <Remove path={path} isGroup actions={actions} />}
      {group.rules.length > 0 ? (
        <ul className="culmen-query-builder__list" role="list">
          {group.rules.map((entry, at) => (
            <Item
              key={at}
              entry={entry}
              path={under(path, at)}
              fields={fields}
              maxLevels={maxLevels}
              actions={actions}
            />
          ))}
        </ul>
      ) : (
        <p className="culmen-query-builder__empty">{t("queryBuilder.empty")}</p>
      )}
      <Adds path={path} canNest={pathOf(path).length + 1 < maxLevels} actions={actions} />
    </>
  );
});

export function QueryBuilder({
  fields: givenFields,
  value,
  defaultValue,
  onValueChange,
  maxLevels = 3,
  className,
  ref,
  role = "group",
  "aria-label": label,
  ...rest
}: QueryBuilderProps) {
  const { t } = useMessages(messages);
  const speaker = useSpeaker<HTMLDivElement>(quietly);
  const fields = useKept(givenFields);
  const [own, setOwn] = useState(() => defaultValue ?? noRules);
  const [status, setStatus] = useState("");
  const shown = value ?? own;
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const latest = useRef({ shown, fields, onValueChange, t });
  useLayoutEffect(() => {
    latest.current = { shown, fields, onValueChange, t };
  });
  const [actions] = useState((): Actions => {
    const change = (next: FilterGroup, details: ChangeDetails) => {
      latest.current.onValueChange?.(next, details);
      if (!details.canceled) setOwn(next);
      return !details.canceled;
    };
    const replace = (path: string, next: FilterRule, details: ChangeDetails) =>
      change(replaceRule(latest.current.shown, pathOf(path), next), details);
    const taken = (write: () => boolean) => {
      const before = latest.current.shown;
      let isAccepted = false;
      flushSync(() => {
        isAccepted = write();
      });
      return isAccepted && latest.current.shown !== before;
    };
    return {
      replace,
      match: (path, match, details) => {
        const group = ruleAt(latest.current.shown, pathOf(path));
        if (group && isFilterGroup(group)) replace(path, { ...group, match }, details);
      },
      add: (path, isGroup, event) => {
        const group = ruleAt(latest.current.shown, pathOf(path));
        const [field] = latest.current.fields;
        if (!group || !isFilterGroup(group) || !field) return;
        const rule = isGroup
          ? { match: "any" as const, rules: [newFilterRule(field)] }
          : newFilterRule(field);
        const next = { ...group, rules: [...group.rules, rule] };
        const details = changeFrom("rule-add", event.nativeEvent);
        if (!taken(() => replace(path, next, details))) return;
        const number = group.rules.length + 1;
        flushSync(() =>
          setStatus(
            latest.current.t(
              isGroup ? "queryBuilder.said.addedGroup" : "queryBuilder.said.addedRule",
              { number },
            ),
          ),
        );
        root
          .current!.querySelector<HTMLElement>(`[data-path="${under(path, number - 1)}"] select`)
          ?.focus();
      },
      remove: (path, isGroup, event) => {
        const removed = pathOf(path);
        const details = changeFrom("remove-press", event.nativeEvent);
        if (!taken(() => change(removeRule(latest.current.shown, removed), details))) return;
        flushSync(() =>
          setStatus(
            latest.current.t(
              isGroup ? "queryBuilder.said.removedGroup" : "queryBuilder.said.removedRule",
              { number: removed.at(-1)! + 1 },
            ),
          ),
        );
        ruleFocusAfterRemove(root.current!, removed)?.focus();
      },
    };
  });
  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-query-builder", className)}
      role={role}
      aria-label={label ?? t("queryBuilder.label")}
    >
      <Group group={shown} path="" fields={fields} maxLevels={maxLevels} actions={actions} />
      <div className="culmen-query-builder__status" aria-live="polite" ref={speaker}>
        {status}
      </div>
    </div>
  );
}
