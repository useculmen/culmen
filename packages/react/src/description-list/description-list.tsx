"use client";

import { classes } from "../classes.ts";
import type {
  DescriptionListItemProps,
  DescriptionListProps,
  DescriptionListRootProps,
} from "./types.ts";

export function Root({
  layout = "rows",
  divided = false,
  className,
  ...rest
}: DescriptionListRootProps) {
  return (
    <dl
      {...rest}
      className={classes("culmen-description-list", className)}
      data-layout={layout}
      data-divided={divided ? "" : undefined}
    />
  );
}

export function Item({ term, className, children, ...rest }: DescriptionListItemProps) {
  return (
    <div {...rest} className={classes("culmen-description-list__item", className)}>
      <dt className="culmen-description-list__term">{term}</dt>
      <dd className="culmen-description-list__details">{children}</dd>
    </div>
  );
}

export function WholeDescriptionList({ items, ...rest }: DescriptionListProps) {
  return (
    <Root {...rest}>
      {items.map(({ term, details }, index) => (
        <Item key={index} term={term}>
          {details}
        </Item>
      ))}
    </Root>
  );
}
