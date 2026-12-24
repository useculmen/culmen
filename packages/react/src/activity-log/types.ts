import type { ActivityEntry } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface ActivityLogProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  entries: readonly ActivityEntry[];
}
