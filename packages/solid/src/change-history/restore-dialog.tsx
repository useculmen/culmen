import { For } from "solid-js";
import type { Field } from "@culmen/core/engines/form";
import {
  keptFieldText,
  restoredFieldText,
  type HistoryTranslate,
  type RestorePreview,
} from "@culmen/core/engines/history";
import { AlertDialog } from "../alert-dialog/alert-dialog.tsx";

export interface RestoreDialogProps {
  open: boolean;
  preview: RestorePreview;
  fields: readonly Field[] | undefined;
  timeZone: string;
  locale: string | undefined;
  t: HistoryTranslate;
  onClose: () => void;
  onRestore: (event: MouseEvent) => void;
  nextFocus: () => HTMLElement | undefined;
}

export function RestoreDialog(props: RestoreDialogProps) {
  const lines = () => [
    ...props.preview.back.map((field) =>
      restoredFieldText(field, props.fields, props.timeZone, props.locale, props.t),
    ),
    ...props.preview.stays.map((field) => keptFieldText(field, props.t)),
  ];
  return (
    <AlertDialog.Root open={props.open} onOpenChange={(open) => !open && props.onClose()}>
      <AlertDialog.Content finalFocus={() => props.nextFocus()}>
        <AlertDialog.Title>{props.t("changeHistory.ask")}</AlertDialog.Title>
        <AlertDialog.Description>
          <For each={lines()} keyed={false}>
            {(line) => <span class="culmen-change-history__line">{line()} </span>}
          </For>
        </AlertDialog.Description>
        <AlertDialog.Actions>
          <AlertDialog.Close variant="outline">{props.t("changeHistory.cancel")}</AlertDialog.Close>
          <AlertDialog.Close
            class="culmen-change-history__restore"
            disabled={props.preview.back.length === 0}
            onClick={(event) => props.onRestore(event)}
          >
            {props.t("changeHistory.restore")}
          </AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
