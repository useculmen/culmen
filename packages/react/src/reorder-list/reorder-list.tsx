"use client";

import { attributeChange, reorderListMessages } from "@culmen/core";
import type { ListChangeDetails } from "@culmen/core/engines/reorder";
import { reorderPrimitive } from "@culmen/core/engines/reorder-primitive";
import { usePrimitive } from "@ui-sdk/react/primitive";
import { useId, useState } from "react";
import { classes } from "../classes.ts";
import { useDraftedOrder } from "../drafted-order.ts";
import { useMessages } from "../locale/locale.tsx";
import { useStableHandle } from "../stable-handle.ts";
import { Rows } from "./reorder-row.tsx";
import type { ReorderListItem, ReorderListProps } from "./types.ts";

export function ReorderList<T extends ReorderListItem>({
  readOnly = false,
  items: given,
  defaultItems,
  onItemsChange,
  children,
  className,
  ...rest
}: ReorderListProps<T>) {
  const { t } = useMessages(reorderListMessages);
  const hintId = useId();
  const [own, setOwn] = useState<readonly T[]>(() => defaultItems ?? []);
  const items = given ?? own;
  const byId = new Map(items.map((item) => [item.id, item]));
  const inOrder = (ids: readonly string[]) => ids.flatMap((id) => byId.get(id) ?? []);
  const order = items.map(({ id }) => id);
  const handle = usePrimitive(reorderPrimitive, {
    order,
    readOnly,
    preview: true,
    onOrderChange: (changed, details) => {
      const next = inOrder(changed);
      onItemsChange?.(next, attributeChange(details) as ListChangeDetails);
      if (!details.canceled) setOwn(next);
    },
    itemLabel: (id) => byId.get(id)?.label,
    message: ({ type, label, position, total }) =>
      t(`reorderList.${type}`, { item: label, position, total }),
  });
  const list = useStableHandle(handle);
  const shown = inOrder(useDraftedOrder(list.instance, order));
  return (
    <div
      role="group"
      {...rest}
      className={classes("culmen-reorder-list", className)}
      data-read-only={readOnly ? "" : undefined}
    >
      {!readOnly && (
        <span className="culmen-reorder-list__hint" id={hintId}>
          {t("reorderList.hint")}
        </span>
      )}
      <Rows list={list} hintId={hintId} readOnly={readOnly} content={children} items={shown} />
    </div>
  );
}
