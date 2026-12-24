"use client";

import type { ChangeDetails } from "@culmen/core";
import { AnchoredMenu, type AnchoredMenuProps } from "../menu/anchored-menu.tsx";
import { CheckboxItem } from "../menu/menu.tsx";

export interface ColumnMenuProps extends Pick<AnchoredMenuProps, "anchor" | "focus" | "onClose"> {
  label: string;
  columns: readonly { key: string; header: string }[];
  shown: readonly string[];
  onShow: (key: string, isShown: boolean, details: ChangeDetails) => void;
}

export function ColumnMenu({ label, columns, shown, onShow, ...rest }: ColumnMenuProps) {
  return (
    <AnchoredMenu {...rest} align="end" aria-label={label}>
      {columns.map(({ key, header }) => (
        <CheckboxItem
          key={key}
          value={key}
          checked={shown.includes(key)}
          disabled={shown.length === 1 && shown.includes(key)}
          closeOnSelect={false}
          onCheckedChange={(isShown, details) => onShow(key, isShown, details)}
        >
          {header}
        </CheckboxItem>
      ))}
    </AnchoredMenu>
  );
}
