"use client";

import { changeHistoryMessages } from "@culmen/core";
import type { Field } from "@culmen/core/engines/form";
import {
  keptFieldText,
  restoredFieldText,
  type RestorePreview,
} from "@culmen/core/engines/history";
import type { MouseEvent } from "react";
import * as AlertDialog from "../alert-dialog/alert-dialog.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface RestoreDialogProps {
  open: boolean;
  preview: RestorePreview;
  fields: readonly Field[] | undefined;
  timeZone: string;
  onClose: () => void;
  onRestore: (event: MouseEvent) => void;
  nextFocus: () => HTMLElement | null;
}

export function RestoreDialog({
  open,
  preview,
  fields,
  timeZone,
  onClose,
  onRestore,
  nextFocus,
}: RestoreDialogProps) {
  const { t, locale } = useMessages(changeHistoryMessages);
  const lines = [
    ...preview.back.map((change) => restoredFieldText(change, fields, timeZone, locale, t)),
    ...preview.stays.map((field) => keptFieldText(field, t)),
  ];
  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <AlertDialog.Content finalFocus={nextFocus}>
        <AlertDialog.Title>{t("changeHistory.ask")}</AlertDialog.Title>
        <AlertDialog.Description>
          {lines.map((line, index) => (
            <span key={index} className="culmen-change-history__line">
              {line}{" "}
            </span>
          ))}
        </AlertDialog.Description>
        <AlertDialog.Actions>
          <AlertDialog.Close variant="outline">{t("changeHistory.cancel")}</AlertDialog.Close>
          <AlertDialog.Close
            className="culmen-change-history__restore"
            disabled={preview.back.length === 0}
            onClick={onRestore}
          >
            {t("changeHistory.restore")}
          </AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
