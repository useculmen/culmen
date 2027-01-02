"use client";

import {
  describeFile,
  importEncodings,
  importFileTypes,
  importRemedies,
  importSeparators,
  type ImportEncoding,
} from "@culmen/core/engines/import";
import { formatFileSize } from "@ui-sdk/react/file-input";
import { Button } from "../button/button.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { FileUpload } from "../file-upload/file-upload.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { WholeProgress as Progress } from "../progress/progress.tsx";
import { useImport, useImportPart } from "./context.ts";
import { ProblemAlert } from "./problem-alert.tsx";

const noFiles: File[] = [];

export function SheetSelect() {
  const { session, t, isDisabled, returnTo } = useImport();
  const sheets = useImportPart(session, (state) => state.sheets);
  if (!sheets || sheets.names.length < 2) return null;
  return (
    <NativeSelect
      className="culmen-data-import__option culmen-data-import__sheet"
      label={t("dataImport.sheet")}
      value={String(sheets.chosen)}
      disabled={isDisabled}
      items={sheets.names.map((name, index) => ({ value: String(index), label: name }))}
      onValueChange={(sheet) => {
        returnTo("sheet");
        void session.setSheet(Number(sheet));
      }}
    />
  );
}

export function SeparatorSelect() {
  const { session, t, isDisabled, returnTo } = useImport();
  const separator = useImportPart(session, ({ table }) => table?.separator);
  return (
    <NativeSelect
      className="culmen-data-import__option culmen-data-import__separator"
      label={t("dataImport.separator")}
      value={separator ?? ""}
      placeholder=""
      disabled={isDisabled}
      items={importSeparators.map(({ value, text }) => ({ value, label: t(text) }))}
      onValueChange={(next) => {
        returnTo("separator");
        void session.setSeparator(next);
      }}
    />
  );
}

export function EncodingSelect() {
  const { session, t, isDisabled, returnTo } = useImport();
  const table = useImportPart(session, (state) => state.table);
  return (
    <NativeSelect
      className="culmen-data-import__option culmen-data-import__encoding"
      label={t("dataImport.encoding")}
      description={table?.isEncodingGuess ? t("dataImport.encodingGuess") : undefined}
      value={table?.encoding ?? ""}
      placeholder=""
      disabled={isDisabled}
      items={importEncodings}
      onValueChange={(encoding) => {
        returnTo("encoding");
        void session.setEncoding(encoding as ImportEncoding);
      }}
    />
  );
}

export function HeaderCheckbox() {
  const { session, t, isDisabled } = useImport();
  const hasHeader = useImportPart(session, ({ table }) => table?.hasHeader ?? false);
  return (
    <Checkbox
      className="culmen-data-import__option"
      checked={hasHeader}
      disabled={isDisabled}
      onCheckedChange={(next) => void session.setHasHeader(next)}
    >
      {t("dataImport.hasHeader")}
    </Checkbox>
  );
}

function Failed() {
  const { session } = useImport();
  const { code, problem } = useImportPart(session, ({ reading }) => reading);
  const hasHeader = useImportPart(session, ({ table }) => table?.hasHeader ?? false);
  const remedy = code && importRemedies[code];
  return (
    <div className="culmen-data-import__failed">
      <ProblemAlert
        title={problem}
        onRetry={remedy === "retry" ? () => void session.retry() : undefined}
      />
      <SheetSelect />
      {remedy === "encoding" && <EncodingSelect />}
      {remedy === "separator" && <SeparatorSelect />}
      {remedy === "header" && hasHeader && <HeaderCheckbox />}
    </div>
  );
}

function Reading() {
  const { session, t } = useImport();
  const name = useImportPart(session, ({ file }) => file?.name ?? "");
  const { done, total } = useImportPart(session, ({ reading }) => reading);
  return (
    <Progress
      className="culmen-data-import__progress"
      label={t("dataImport.reading", { name })}
      value={total > 0 ? (done / total) * 100 : null}
    />
  );
}

export function FileStep() {
  const { session, fields, limits, t, locale, isDisabled } = useImport();
  const status = useImportPart(session, ({ reading }) => reading.status);
  const file = useImportPart(session, (state) => state.file);
  if (status === "running")
    return (
      <>
        <Reading />
        <div className="culmen-data-import__actions">
          <Button
            className="culmen-data-import__cancel"
            variant="outline"
            onClick={() => session.cancel()}
          >
            {t("dataImport.cancel")}
          </Button>
        </div>
      </>
    );
  return (
    <>
      {status === "failed" && <Failed />}
      {file && (
        <p className="culmen-data-import__file">
          <span className="culmen-data-import__file-name">{file.name}</span>
          <span className="culmen-data-import__file-size">{formatFileSize(file.size, locale)}</span>
        </p>
      )}
      <FileUpload
        label={t("dataImport.file")}
        description={describeFile(fields, limits, t, locale)}
        dropLabel={t("dataImport.dropFile")}
        browseLabel={t("dataImport.pickFile")}
        accept={importFileTypes}
        value={noFiles}
        disabled={isDisabled}
        onValueChange={([next]) => {
          if (next) void session.choose(next);
        }}
        onReject={(rejected) => {
          const other = rejected.find(({ reasons }) => reasons.includes("file-type"));
          if (other) void session.choose(other.file);
        }}
      />
      {status === "done" && (
        <div className="culmen-data-import__actions">
          <Button
            className="culmen-data-import__next"
            disabled={isDisabled}
            onClick={() => void session.next()}
          >
            {t("dataImport.continue")}
          </Button>
        </div>
      )}
    </>
  );
}
