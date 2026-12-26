"use client";

import { accessListMessages } from "@culmen/core";
import { roleLabel, type AccessChange, type AccessRole } from "@culmen/core/engines/access";
import { useState } from "react";
import { AlertDialog } from "../alert-dialog/index.ts";
import { useMessages } from "../locale/locale.tsx";

export interface ConfirmProps {
  change: AccessChange | undefined;
  roles: readonly AccessRole[];
  onConfirm: (event: Event) => void;
  onClose: () => void;
}

export function Confirm({ change, roles, onConfirm, onClose }: ConfirmProps) {
  const { t } = useMessages(accessListMessages);
  const [last, setLast] = useState(change);
  if (change && change !== last) setLast(change);
  const shown = change ?? last;
  const role = shown?.kind === "role" ? roleLabel(shown.role, roles) : undefined;
  return (
    <AlertDialog.Root
      open={change !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialog.Content>
        <AlertDialog.Title>
          {role ? t("accessList.lowerTitle", { role }) : t("accessList.leaveTitle")}
        </AlertDialog.Title>
        <AlertDialog.Description>
          {t(role ? "accessList.lowerDetail" : "accessList.leaveDetail")}
        </AlertDialog.Description>
        <AlertDialog.Actions>
          <AlertDialog.Close variant="outline">{t("accessList.cancel")}</AlertDialog.Close>
          <AlertDialog.Close danger onClick={({ nativeEvent }) => onConfirm(nativeEvent)}>
            {t(role ? "accessList.confirmLower" : "accessList.confirmLeave")}
          </AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
