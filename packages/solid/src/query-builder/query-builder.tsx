import { createSignal, flush, For, Match, omit, Show, Switch, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  filterFieldOperators,
  filterFieldOptions,
  filterFieldType,
  filterOperators,
  isFilterGroup,
  operatorText,
  removeRule,
  replaceRule,
  ruleAt,
  withOperator,
  type FilterField,
  type FilterGroup,
  type FilterOperator,
  type FilterRule,
  type GridFilter,
  type RulePath,
} from "@culmen/core/filter";
import {
  filterBarMessages,
  filterMessages,
  queryBuilderMessages,
  type ChangeDetails,
} from "@culmen/core";
import { addIcon, closeIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Select } from "../select/select.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { createSpeaker } from "../speaker.ts";

const messages = { ...filterMessages, ...filterBarMessages, ...queryBuilderMessages };

export interface QueryBuilderProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  fields: readonly FilterField[];
  value?: FilterGroup;
  defaultValue?: FilterGroup;
  onValueChange?: (value: FilterGroup, details: ChangeDetails) => void;
  maxLevels?: number;
}

const noRules: FilterGroup = { match: "all", rules: [] };

const operatorsOf = (field: FilterField): readonly FilterOperator[] =>
  field.operators ?? [...filterFieldOperators(field), "empty", "not-empty"];

const newRule = (field: FilterField): GridFilter => ({
  key: field.key,
  operator: operatorsOf(field)[0]!,
  values: [],
});

export function QueryBuilder(props: QueryBuilderProps) {
  const { t } = useMessages(messages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const rest = omit(
    props,
    "fields",
    "value",
    "defaultValue",
    "onValueChange",
    "maxLevels",
    "class",
    "ref",
  );
  const [own, setOwn] = createSignal(untrack(() => props.defaultValue ?? noRules));
  const [status, setStatus] = createSignal("");
  const value = () => props.value ?? own();
  let root!: HTMLDivElement;

  const change = (next: FilterGroup, details: ChangeDetails) => {
    props.onValueChange?.(next, details);
    if (!details.canceled) setOwn(next);
    return !details.canceled;
  };
  const replace = (path: RulePath, next: FilterRule, details: ChangeDetails) =>
    change(replaceRule(value(), path, next), details);

  const elementAt = (path: RulePath) =>
    root.querySelector<HTMLElement>(`[data-path="${path.join(".")}"]`);

  const add = (path: RulePath, isGroup: boolean, event: Event) => {
    const group = ruleAt(value(), path);
    const [field] = props.fields;
    if (!group || !isFilterGroup(group) || !field) return;
    const rule = isGroup ? { match: "any" as const, rules: [newRule(field)] } : newRule(field);
    const next = { ...group, rules: [...group.rules, rule] };
    const before = value();
    if (!replace(path, next, changeFrom("rule-add", event))) return;
    flush();
    if (value() === before) return;
    setStatus(
      t(isGroup ? "queryBuilder.said.addedGroup" : "queryBuilder.said.addedRule", {
        number: group.rules.length + 1,
      }),
    );
    flush();
    elementAt([...path, group.rules.length])
      ?.querySelector("select")
      ?.focus();
  };

  const remove = (path: RulePath, isGroup: boolean, event: Event) => {
    const before = value();
    if (!change(removeRule(before, path), changeFrom("remove-press", event))) return;
    flush();
    if (value() === before) return;
    setStatus(
      t(isGroup ? "queryBuilder.said.removedGroup" : "queryBuilder.said.removedRule", {
        number: path.at(-1)! + 1,
      }),
    );
    flush();
    let above = path;
    let target: HTMLElement | null | undefined;
    while (!target && above.length > 0) {
      const parent = above.slice(0, -1);
      const near = elementAt(above) ?? elementAt([...parent, above.at(-1)! - 1]);
      target = near?.querySelector<HTMLElement>(":scope > .culmen-query-builder__remove");
      above = parent;
    }
    (target ?? root.querySelector<HTMLElement>(".culmen-query-builder__add"))?.focus();
  };

  const Rule = (rule: { filter: GridFilter; path: RulePath }) => {
    const known = () => props.fields.find((field) => field.key === rule.filter.key);
    const field = (): FilterField => known() ?? { key: rule.filter.key, label: rule.filter.key };
    const type = () => filterFieldType(field());
    const inputs = () => {
      if (rule.filter.operator === "between") return ["from", "to"] as const;
      if (filterOperators[rule.filter.operator].max === 0) return [];
      return Array.from({ length: Math.max(rule.filter.values.length, 1) }, () => "value" as const);
    };
    const operators = () => {
      const all = operatorsOf(field());
      return all.includes(rule.filter.operator) ? all : [rule.filter.operator, ...all];
    };
    const operatorLabel = (operator: FilterOperator) => {
      if (type() === "choice" && operator === "is") return t("queryBuilder.anyOf");
      if (type() === "choice" && operator === "is-not") return t("queryBuilder.noneOf");
      return operatorText(operator, type(), t);
    };
    const write = (at: number, text: string, details: ChangeDetails) => {
      const input = details.event?.target;
      if (input instanceof HTMLInputElement && input.validity.badInput) return;
      if (text === (rule.filter.values[at] ?? "")) return;
      const values = inputs().map((_, index) =>
        index === at ? text : (rule.filter.values[index] ?? ""),
      );
      replace(rule.path, { ...rule.filter, values }, details);
    };
    return (
      <>
        <NativeSelect
          class="culmen-query-builder__field"
          label={t("queryBuilder.field")}
          size="sm"
          value={rule.filter.key}
          items={(known() ? props.fields : [field(), ...props.fields]).map(({ key, label }) => ({
            value: key,
            label,
          }))}
          onValueChange={(key, details) => {
            const next = props.fields.find((entry) => entry.key === key);
            if (next) replace(rule.path, newRule(next), details);
          }}
        />
        <NativeSelect
          class="culmen-query-builder__operator"
          label={t("queryBuilder.operator")}
          size="sm"
          value={rule.filter.operator}
          items={operators().map((operator) => ({
            value: operator,
            label: operatorLabel(operator),
          }))}
          onValueChange={(operator, details) =>
            replace(
              rule.path,
              withOperator(rule.filter, operator as FilterOperator, field()),
              details,
            )
          }
        />
        <div class="culmen-query-builder__values">
          <Switch>
            <Match when={inputs().length > 0 && type() === "choice"}>
              <Select
                label={t("filterBar.value")}
                size="sm"
                multiple
                placeholder={t("queryBuilder.choose")}
                items={filterFieldOptions(field())}
                value={[...rule.filter.values]}
                onValueChange={(values, details) =>
                  replace(rule.path, { ...rule.filter, values }, details)
                }
              />
            </Match>
            <Match when={type() !== "choice"}>
              <For each={inputs()} keyed={false}>
                {(name, at) => (
                  <TextField
                    label={t(`filterBar.${name()}`)}
                    size="sm"
                    type={type()}
                    step={type() === "number" ? "any" : undefined}
                    value={rule.filter.values[at] ?? ""}
                    onValueChange={(text, details) => write(at, text, details)}
                  />
                )}
              </For>
            </Match>
          </Switch>
        </div>
      </>
    );
  };

  const Remove = (button: {
    path: RulePath;
    label: "queryBuilder.removeGroup" | "queryBuilder.removeRule";
  }) => (
    <IconButton
      class="culmen-query-builder__remove"
      icon={closeIcon}
      size="sm"
      aria-label={t(button.label, { number: button.path.at(-1)! + 1 })}
      onClick={(event) => remove(button.path, button.label === "queryBuilder.removeGroup", event)}
    />
  );

  const Group = (part: { group: FilterGroup; path: RulePath }) => (
    <>
      <div class="culmen-query-builder__match">
        <NativeSelect
          label={t("queryBuilder.match")}
          size="sm"
          value={part.group.match}
          items={(["all", "any"] as const).map((match) => ({
            value: match,
            label: t(`queryBuilder.${match}`),
          }))}
          onValueChange={(match, details) =>
            replace(part.path, { ...part.group, match: match as FilterGroup["match"] }, details)
          }
        />
      </div>
      <Show when={part.path.length > 0}>
        <Remove path={part.path} label="queryBuilder.removeGroup" />
      </Show>
      <Show
        when={part.group.rules.length > 0}
        fallback={<p class="culmen-query-builder__empty">{t("queryBuilder.empty")}</p>}
      >
        <ul class="culmen-query-builder__list" role="list">
          <For each={part.group.rules} keyed={false}>
            {(entry, at) => {
              const path = () => [...part.path, at];
              const isGroup = () => isFilterGroup(entry());
              return (
                <li class="culmen-query-builder__item">
                  <div
                    class={isGroup() ? "culmen-query-builder__group" : "culmen-query-builder__rule"}
                    role="group"
                    aria-label={t(isGroup() ? "queryBuilder.group" : "queryBuilder.rule", {
                      number: at + 1,
                    })}
                    data-path={path().join(".")}
                  >
                    <Show
                      when={isGroup()}
                      fallback={
                        <>
                          <Rule filter={entry() as GridFilter} path={path()} />
                          <Remove path={path()} label="queryBuilder.removeRule" />
                        </>
                      }
                    >
                      <Group group={entry() as FilterGroup} path={path()} />
                    </Show>
                  </div>
                </li>
              );
            }}
          </For>
        </ul>
      </Show>
      <div class="culmen-query-builder__actions">
        <Button
          class="culmen-query-builder__add"
          variant="ghost"
          size="sm"
          startIcon={addIcon}
          onClick={(event) => add(part.path, false, event)}
        >
          {t("queryBuilder.addRule")}
        </Button>
        <Show when={part.path.length + 1 < (props.maxLevels ?? 3)}>
          <Button
            variant="ghost"
            size="sm"
            startIcon={addIcon}
            onClick={(event) => add(part.path, true, event)}
          >
            {t("queryBuilder.addGroup")}
          </Button>
        </Show>
      </div>
    </>
  );

  return (
    <div
      role="group"
      aria-label={t("queryBuilder.label")}
      {...rest}
      ref={[props.ref, (element: HTMLDivElement) => (root = element)]}
      class={["culmen-query-builder", props.class]}
    >
      <Group group={value()} path={[]} />
      <div class="culmen-query-builder__status" aria-live="polite" ref={speaker}>
        {status()}
      </div>
    </div>
  );
}
