"use client";

import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import type { SuggestionsProps } from "./types.ts";

export function Suggestions({
  layout = "wrap",
  items,
  onSelect,
  className,
  ...rest
}: SuggestionsProps) {
  return (
    <div
      {...rest}
      className={classes("culmen-suggestions", className)}
      role="group"
      data-layout={layout}
    >
      {items.map((item, index) => (
        <Button
          key={`${items.slice(0, index).filter((earlier) => earlier === item).length}-${item}`}
          className="culmen-suggestions__item"
          variant="outline"
          size="sm"
          onClick={() => onSelect(item)}
        >
          {item}
        </Button>
      ))}
    </div>
  );
}
