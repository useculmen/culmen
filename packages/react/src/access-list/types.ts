import type { ChangeDetails, LoadStatus } from "@culmen/core";
import type {
  AccessAnswer,
  AccessEntry,
  AccessRole,
  GeneralAccess,
  Invitation,
  InviteAnswer,
} from "@culmen/core/engines/access";
import type { Operator } from "@culmen/core/engines/bridge";
import type { ComponentPropsWithRef } from "react";

export interface AccessListProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  label: string;
  entries: readonly AccessEntry[];
  roles: readonly AccessRole[];
  ownerRole?: string | undefined;
  defaultRole?: string | undefined;
  defaultEmails?: readonly string[] | undefined;
  domains?: readonly string[] | undefined;
  maxInvites?: number | undefined;
  status?: LoadStatus | undefined;
  onRetry?: (() => void) | undefined;
  onInvite?:
    | ((invitation: Invitation, details: ChangeDetails<"submit">) => InviteAnswer)
    | undefined;
  onRoleChange?:
    | ((id: string, role: string, details: ChangeDetails<"item-press">) => AccessAnswer)
    | undefined;
  onRemove?: ((id: string, details: ChangeDetails<"remove-press">) => AccessAnswer) | undefined;
  onResend?: ((id: string, details: ChangeDetails<"resend-press">) => AccessAnswer) | undefined;
  general?: GeneralAccess | undefined;
  onGeneralChange?:
    | ((value: string, details: ChangeDetails<"item-press">) => AccessAnswer)
    | undefined;
  link?: string | undefined;
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}
