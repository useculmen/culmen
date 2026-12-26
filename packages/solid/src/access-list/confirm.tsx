import { createMemo } from "solid-js";
import { accessListMessages } from "@culmen/core";
import { roleLabel, type AccessChange, type AccessRole } from "@culmen/core/engines/access";
import { AlertDialog } from "../alert-dialog/alert-dialog.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface ConfirmProps {
  change: AccessChange | undefined;
  roles: readonly AccessRole[];
  onConfirm: (event: MouseEvent) => void;
  onClose: () => void;
}

export function Confirm(props: ConfirmProps) {
  const { t } = useMessages(accessListMessages);
  const shown = createMemo<AccessChange>((last) => props.change ?? last ?? { kind: "remove" });
  const role = () => {
    const change = shown();
    return change.kind === "role" ? roleLabel(change.role, props.roles) : undefined;
  };
  return (
    <AlertDialog.Root
      open={props.change !== undefined}
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <AlertDialog.Content>
        <AlertDialog.Title>
          {role() ? t("accessList.lowerTitle", { role: role()! }) : t("accessList.leaveTitle")}
        </AlertDialog.Title>
        <AlertDialog.Description>
          {t(role() ? "accessList.lowerDetail" : "accessList.leaveDetail")}
        </AlertDialog.Description>
        <AlertDialog.Actions>
          <AlertDialog.Close variant="outline">{t("accessList.cancel")}</AlertDialog.Close>
          <AlertDialog.Close danger onClick={(event) => props.onConfirm(event)}>
            {t(role() ? "accessList.confirmLower" : "accessList.confirmLeave")}
          </AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
