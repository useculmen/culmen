"use client";

import {
  dateOrders,
  decimalMarks,
  describeHidden,
  describeMatch,
  describeSamples,
  type ImportColumn,
  type ImportState,
} from "@culmen/core/engines/import";
import { memo } from "react";
import { Button } from "../button/button.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { useImport, useImportPart } from "./context.ts";
import { EncodingSelect, HeaderCheckbox, SeparatorSelect, SheetSelect } from "./file-step.tsx";
import { ProblemAlert } from "./problem-alert.tsx";

const leftOut = "$leave-out";

export function FormatSelect({
  column: { key, label, field, format },
  isNamed = false,
}: {
  column: ImportColumn;
  isNamed?: boolean;
}) {
  const { session, fields, t, isDisabled } = useImport();
  const type = fields.find(({ name }) => name === field)?.type;
  const isDate = type === "date" || type === "date-time";
  const text = t(isDate ? "dataImport.dateOrder" : "dataImport.decimal");
  return (
    <NativeSelect
      className="culmen-data-import__format"
      label={isNamed ? `${label}: ${text}` : text}
      value={(isDate ? format?.dateOrder : format?.decimal) ?? ""}
      placeholder={t("dataImport.choose")}
      disabled={isDisabled}
      items={(isDate ? dateOrders : decimalMarks).map(({ value, text: name }) => ({
        value,
        label: t(name),
      }))}
      onValueChange={(value) =>
        void session.setFormat(
          key,
          isDate
            ? { dateOrder: value as (typeof dateOrders)[number]["value"] }
            : { decimal: value as (typeof decimalMarks)[number]["value"] },
        )
      }
    />
  );
}

const Column = memo(function Column({ column }: { column: ImportColumn }) {
  const { session, fields, t, isDisabled } = useImport();
  const { key, label, field } = column;
  const samples = describeSamples(column, t);
  const how = describeMatch(column, t);
  return (
    <li className="culmen-data-import__column" data-matched={field === undefined ? undefined : ""}>
      <NativeSelect
        className="culmen-data-import__field"
        label={label}
        description={
          <>
            {samples && <span className="culmen-data-import__sample">{samples}</span>}
            {how && <span className="culmen-data-import__matched">{how}</span>}
          </>
        }
        value={field ?? leftOut}
        disabled={isDisabled}
        items={[
          { value: leftOut, label: t("dataImport.leaveOut") },
          ...fields.map((one) => ({ value: one.name, label: one.label })),
        ]}
        onValueChange={(next) => void session.match(key, next === leftOut ? null : next)}
      />
      {column.format?.isAmbiguous && <FormatSelect column={column} />}
    </li>
  );
});

const readCounts = ({ table, columns }: ImportState) => ({
  count: table?.rowCount ?? 0,
  matched: columns.filter(({ field }) => field !== undefined).length,
  columns: columns.length,
});

function Read() {
  const { session, t } = useImport();
  const counts = useImportPart(session, readCounts);
  return <p className="culmen-data-import__summary">{t("dataImport.read", counts)}</p>;
}

function Hidden() {
  const { session, t } = useImport();
  const hidden = useImportPart(session, (state) => describeHidden(state, t));
  return hidden === undefined ? null : <p className="culmen-data-import__line">{hidden}</p>;
}

export function StepAlert() {
  const { session } = useImport();
  const alert = useImportPart(session, (state) => state.alert);
  return alert === undefined ? null : <ProblemAlert title={alert} />;
}

function Columns() {
  const { session } = useImport();
  const columns = useImportPart(session, (state) => state.columns);
  return (
    <ul className="culmen-data-import__columns" role="list">
      {columns.map((column) => (
        <Column key={column.key} column={column} />
      ))}
    </ul>
  );
}

export function MatchStep() {
  const { session, t, isDisabled, hasTable } = useImport();
  const hasSeparator = useImportPart(session, ({ table }) => table?.separator !== undefined);
  const hasEncoding = useImportPart(session, ({ table }) => table?.encoding !== undefined);
  return (
    <>
      <Read />
      <Hidden />
      {!hasTable && (
        <div className="culmen-data-import__options">
          <SheetSelect />
          {hasSeparator && <SeparatorSelect />}
          {hasEncoding && <EncodingSelect />}
          <HeaderCheckbox />
        </div>
      )}
      <StepAlert />
      <Columns />
      <div className="culmen-data-import__actions">
        {!hasTable && (
          <Button
            className="culmen-data-import__back"
            variant="outline"
            disabled={isDisabled}
            onClick={() => session.back()}
          >
            {t("dataImport.back")}
          </Button>
        )}
        <Button
          className="culmen-data-import__next"
          disabled={isDisabled}
          onClick={() => void session.next()}
        >
          {t("dataImport.continue")}
        </Button>
      </div>
    </>
  );
}
