import { createMemo, For, Show } from "solid-js";
import {
  dateOrders,
  decimalMarks,
  describeHidden,
  describeMatch,
  describeSamples,
  type ImportColumn,
} from "@culmen/core/engines/import";
import { Button } from "../button/button.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { useImport } from "./context.ts";
import { EncodingSelect, HeaderCheckbox, SeparatorSelect, SheetSelect } from "./file-step.tsx";
import { ProblemAlert } from "./problem-alert.tsx";

const leftOut = "$leave-out";

export function FormatSelect(props: { column: ImportColumn; isNamed?: boolean }) {
  const { session, fields, t, isDisabled } = useImport();
  const isDate = () => {
    const type = fields().find(({ name }) => name === props.column.field)?.type;
    return type === "date" || type === "date-time";
  };
  const text = () => t(isDate() ? "dataImport.dateOrder" : "dataImport.decimal");
  return (
    <NativeSelect
      class="culmen-data-import__format"
      label={props.isNamed ? `${props.column.label}: ${text()}` : text()}
      value={(isDate() ? props.column.format?.dateOrder : props.column.format?.decimal) ?? ""}
      placeholder={t("dataImport.choose")}
      disabled={isDisabled()}
      items={(isDate() ? dateOrders : decimalMarks).map(({ value, text: name }) => ({
        value,
        label: t(name),
      }))}
      onValueChange={(value) =>
        void session.setFormat(
          props.column.key,
          isDate()
            ? { dateOrder: value as (typeof dateOrders)[number]["value"] }
            : { decimal: value as (typeof decimalMarks)[number]["value"] },
        )
      }
    />
  );
}

function Column(props: { column: ImportColumn }) {
  const { session, fields, t, isDisabled } = useImport();
  const samples = () => describeSamples(props.column, t);
  const how = () => describeMatch(props.column, t);
  return (
    <li
      class="culmen-data-import__column"
      data-matched={props.column.field === undefined ? undefined : ""}
    >
      <NativeSelect
        class="culmen-data-import__field"
        label={props.column.label}
        description={
          <>
            <Show when={samples()}>
              <span class="culmen-data-import__sample">{samples()}</span>
            </Show>
            <Show when={how()}>
              <span class="culmen-data-import__matched">{how()}</span>
            </Show>
          </>
        }
        value={props.column.field ?? leftOut}
        disabled={isDisabled()}
        items={[
          { value: leftOut, label: t("dataImport.leaveOut") },
          ...fields().map(({ name, label }) => ({ value: name, label })),
        ]}
        onValueChange={(field) =>
          void session.match(props.column.key, field === leftOut ? null : field)
        }
      />
      <Show when={props.column.format?.isAmbiguous}>
        <FormatSelect column={props.column} />
      </Show>
    </li>
  );
}

export function MatchStep() {
  const { session, state, t, isDisabled, hasTable } = useImport();
  const columns = createMemo(() => state().columns);
  const table = () => state().table;
  return (
    <>
      <p class="culmen-data-import__summary">
        {t("dataImport.read", {
          count: table()?.rowCount ?? 0,
          matched: columns().filter(({ field }) => field !== undefined).length,
          columns: columns().length,
        })}
      </p>
      <Show when={describeHidden(state(), t)}>
        {(hidden) => <p class="culmen-data-import__line">{hidden()}</p>}
      </Show>
      <Show when={!hasTable()}>
        <div class="culmen-data-import__options">
          <SheetSelect />
          <Show when={table()?.separator !== undefined}>
            <SeparatorSelect />
          </Show>
          <Show when={table()?.encoding !== undefined}>
            <EncodingSelect />
          </Show>
          <HeaderCheckbox />
        </div>
      </Show>
      <Show when={state().alert}>
        <ProblemAlert title={state().alert} />
      </Show>
      <ul class="culmen-data-import__columns" role="list">
        <For each={columns()} keyed={({ key }) => key}>
          {(column) => <Column column={column()} />}
        </For>
      </ul>
      <div class="culmen-data-import__actions">
        <Show when={!hasTable()}>
          <Button
            class="culmen-data-import__back"
            variant="outline"
            disabled={isDisabled()}
            onClick={session.back}
          >
            {t("dataImport.back")}
          </Button>
        </Show>
        <Button
          class="culmen-data-import__next"
          disabled={isDisabled()}
          onClick={() => void session.next()}
        >
          {t("dataImport.continue")}
        </Button>
      </div>
    </>
  );
}
