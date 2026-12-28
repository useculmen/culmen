import type { ChangeDetails, LoadStatus } from "@culmen/core";
import type { Operator } from "@culmen/core/engines/bridge";
import type {
  NotificationAnswer,
  NotificationChoiceChange,
  NotificationTopic,
  NotificationWay,
} from "@culmen/core/engines/notifications";
import type { LoadStateProps } from "../load-state/types.ts";

export interface NotificationSettingsProps extends Omit<
  LoadStateProps,
  "status" | "empty" | "filtered" | "emptyState" | "placeholder" | "onClear" | "children"
> {
  ways: readonly NotificationWay[];
  topics: readonly NotificationTopic[];
  status?: LoadStatus | undefined;
  onChoiceChange?:
    | ((
        change: NotificationChoiceChange,
        details: ChangeDetails<"choice-press">,
      ) => NotificationAnswer)
    | undefined;
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
}
