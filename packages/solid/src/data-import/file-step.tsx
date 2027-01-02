import { Show } from "solid-js";
import { formatFileSize } from "@ui-sdk/solid/file-input";
import {
  describeFile,
  importEncodings,
  importFileTypes,
  importRemedies,
  importSeparators,
  type ImportEncoding,
} from "@culmen/core/engines/import";
import { Button } from "../button/button.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { FileUpload } from "../file-upload/file-upload.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Progress } from "../progress/progress.tsx";
import { useImport } from "./context.ts";
import { ProblemAlert } from "./problem-alert.tsx";

const noFiles: File[] = [];

export function SheetSelect() {
  const { session, state, t, isDisabled, returnTo } = useImport();
  const names = () => state().sheets?.names ?? [];
  return (
    <Show when={names().length > 1}>
      <NativeSelect
        class="culmen-data-import__option culmen-data-import__sheet"
        label={t("dataImport.sheet")}
        value={String(state().sheets?.chosen ?? 0)}
        disabled={isDisabled()}
        items={names().map((name, index) => ({ value: String(index), label: name }))}
        onValueChange={(sheet) => {
          returnTo("sheet");
          void session.setSheet(Number(sheet));
        }}
      />
    </Show>
  );
}

export function SeparatorSelect() {
  const { session, state, t, isDisabled, returnTo } = useImport();
  return (
    <NativeSelect
      class="culmen-data-import__option culmen-data-import__separator"
      label={t("dataImport.separator")}
      value={state().table?.separator ?? ""}
      placeholder=""
      disabled={isDisabled()}
      items={importSeparators.map(({ value, text }) => ({ value, label: t(text) }))}
      onValueChange={(separator) => {
        returnTo("separator");
        void session.setSeparator(separator);
      }}
    />
  );
}

export function EncodingSelect() {
  const { session, state, t, isDisabled, returnTo } = useImport();
  return (
    <NativeSelect
      class="culmen-data-import__option culmen-data-import__encoding"
      label={t("dataImport.encoding")}
      description={state().table?.isEncodingGuess ? t("dataImport.encodingGuess") : undefined}
      value={state().table?.encoding ?? ""}
      placeholder=""
      disabled={isDisabled()}
      items={importEncodings}
      onValueChange={(encoding) => {
        returnTo("encoding");
        void session.setEncoding(encoding as ImportEncoding);
      }}
    />
  );
}

export function HeaderCheckbox() {
  const { session, state, t, isDisabled } = useImport();
  return (
    <Checkbox
      class="culmen-data-import__option"
      checked={state().table?.hasHeader ?? false}
      disabled={isDisabled()}
      onCheckedChange={(hasHeader) => void session.setHasHeader(hasHeader)}
    >
      {t("dataImport.hasHeader")}
    </Checkbox>
  );
}

function Failed() {
  const { session, state } = useImport();
  const remedy = () => {
    const { code } = state().reading;
    return code && importRemedies[code];
  };
  return (
    <div class="culmen-data-import__failed">
      <ProblemAlert
        title={state().reading.problem}
        onRetry={remedy() === "retry" ? () => void session.retry() : undefined}
      />
      <SheetSelect />
      <Show when={remedy() === "encoding"}>
        <EncodingSelect />
      </Show>
      <Show when={remedy() === "separator"}>
        <SeparatorSelect />
      </Show>
      <Show when={remedy() === "header" && state().table?.hasHeader}>
        <HeaderCheckbox />
      </Show>
    </div>
  );
}

export function FileStep() {
  const { session, state, fields, limits, t, locale, isDisabled } = useImport();
  const reading = () => state().reading;
  const isReading = () => reading().status === "running";
  return (
    <>
      <Show when={reading().status === "failed"}>
        <Failed />
      </Show>
      <Show when={!isReading() && state().file}>
        {(file) => (
          <p class="culmen-data-import__file">
            <span class="culmen-data-import__file-name">{file().name}</span>
            <span class="culmen-data-import__file-size">
              {formatFileSize(file().size, locale())}
            </span>
          </p>
        )}
      </Show>
      <Show
        when={isReading()}
        fallback={
          <FileUpload
            label={t("dataImport.file")}
            description={describeFile(fields(), limits(), t, locale())}
            dropLabel={t("dataImport.dropFile")}
            browseLabel={t("dataImport.pickFile")}
            accept={importFileTypes}
            value={noFiles}
            disabled={isDisabled()}
            onValueChange={([file]) => file && void session.choose(file)}
            onReject={(rejected) => {
              const other = rejected.find(({ reasons }) => reasons.includes("file-type"));
              if (other) void session.choose(other.file);
            }}
          />
        }
      >
        <Progress
          class="culmen-data-import__progress"
          label={t("dataImport.reading", { name: state().file?.name ?? "" })}
          value={reading().total > 0 ? (reading().done / reading().total) * 100 : null}
        />
      </Show>
      <Show when={isReading() || reading().status === "done"}>
        <div class="culmen-data-import__actions">
          <Show
            when={isReading()}
            fallback={
              <Button
                class="culmen-data-import__next"
                disabled={isDisabled()}
                onClick={() => void session.next()}
              >
                {t("dataImport.continue")}
              </Button>
            }
          >
            <Button class="culmen-data-import__cancel" variant="outline" onClick={session.cancel}>
              {t("dataImport.cancel")}
            </Button>
          </Show>
        </div>
      </Show>
    </>
  );
}
