"use client";

import type { PaletteCommand, PaletteRow } from "@culmen/core";
import {
  CommandGroup,
  CommandGroupLabel,
  CommandItem,
  CommandSeparator,
  CommandShortcut,
} from "@ui-sdk/react/command";
import { memo } from "react";
import { defined } from "../defined.ts";
import { Highlight } from "../highlight/highlight.tsx";
import { Icon } from "../icon/icon.tsx";

interface ItemProps {
  command: PaletteCommand;
  index: number | undefined;
  query: string;
}

const Item = memo(function Item({ command, index, query }: ItemProps) {
  const { value, item, isPlain } = command;
  const opensPage = item.items !== undefined;
  return (
    <CommandItem
      className="culmen-command-palette__item"
      value={value}
      label={item.label}
      keywords={item.keywords ?? []}
      disabled={item.disabled ?? false}
      {...defined({ index, shortcut: item.shortcut, page: opensPage ? value : undefined })}
      data-page={opensPage ? "" : undefined}
    >
      {item.icon && <Icon icon={item.icon} className="culmen-command-palette__icon" decorative />}
      {query !== "" && !isPlain ? <Highlight text={item.label} query={query} /> : item.label}
      {item.shortcut && <CommandShortcut className="culmen-command-palette__shortcut" />}
    </CommandItem>
  );
});

interface RowsProps {
  rows: readonly PaletteRow[];
  partial: boolean;
  query: string;
}

export function Rows({ rows, partial, query }: RowsProps) {
  return rows.map((row) => {
    if (row.type === "separator")
      return <CommandSeparator key={row.key} className="culmen-command-palette__separator" />;
    if (row.type === "item")
      return (
        <Item
          key={row.key}
          command={row.command}
          index={partial ? row.index : undefined}
          query={query}
        />
      );
    return (
      <CommandGroup
        key={row.key}
        className="culmen-command-palette__group"
        aria-label={row.heading ? undefined : row.label}
      >
        {row.heading && (
          <CommandGroupLabel className="culmen-command-palette__group-label">
            {row.label}
          </CommandGroupLabel>
        )}
        <Rows rows={row.rows} partial={partial} query={query} />
      </CommandGroup>
    );
  });
}
