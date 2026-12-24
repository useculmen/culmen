"use client";

import { attributeChange, paginationMessages } from "@culmen/core";
import {
  Pagination as UiPagination,
  PaginationEllipsis as UiEllipsis,
  PaginationFirst as UiFirst,
  PaginationItem as UiItem,
  PaginationLast as UiLast,
  PaginationLink as UiLink,
  PaginationList as UiList,
  PaginationNext as UiNext,
  PaginationPrevious as UiPrevious,
} from "@ui-sdk/react/pagination";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type {
  PaginationEllipsisProps,
  PaginationItemProps,
  PaginationLinkProps,
  PaginationListProps,
  PaginationRootProps,
  PaginationStepProps,
} from "./types.ts";

export function Root({ className, onPageChange, ...rest }: PaginationRootProps) {
  const { t } = useMessages(paginationMessages);
  return (
    <UiPagination
      aria-label={t("pagination.label")}
      {...rest}
      onPageChange={(page, details) => onPageChange?.(page, attributeChange(details))}
      className={classes("culmen-pagination", className)}
    />
  );
}

export function Item({ className, ...rest }: PaginationItemProps) {
  return <UiItem {...rest} className={classes("culmen-pagination__item", className)} />;
}

export function Link({ className, ...rest }: PaginationLinkProps) {
  const { t } = useMessages(paginationMessages);
  return (
    <UiLink
      aria-label={t("pagination.page", { page: rest.page })}
      {...rest}
      className={classes("culmen-pagination__link", className)}
    />
  );
}

export function Previous({ className, children, ...rest }: PaginationStepProps) {
  const { t } = useMessages(paginationMessages);
  return (
    <UiPrevious
      {...rest}
      className={classes("culmen-pagination__step", className)}
      data-step="previous"
    >
      {children ?? t("pagination.previous")}
    </UiPrevious>
  );
}

export function Next({ className, children, ...rest }: PaginationStepProps) {
  const { t } = useMessages(paginationMessages);
  return (
    <UiNext {...rest} className={classes("culmen-pagination__step", className)} data-step="next">
      {children ?? t("pagination.next")}
    </UiNext>
  );
}

export function First({ className, children, ...rest }: PaginationStepProps) {
  const { t } = useMessages(paginationMessages);
  return (
    <UiFirst {...rest} className={classes("culmen-pagination__step", className)} data-step="first">
      {children ?? t("pagination.first")}
    </UiFirst>
  );
}

export function Last({ className, children, ...rest }: PaginationStepProps) {
  const { t } = useMessages(paginationMessages);
  return (
    <UiLast {...rest} className={classes("culmen-pagination__step", className)} data-step="last">
      {children ?? t("pagination.last")}
    </UiLast>
  );
}

export function Ellipsis({ className, ...rest }: PaginationEllipsisProps) {
  return <UiEllipsis {...rest} className={classes("culmen-pagination__ellipsis", className)} />;
}

export function List({ className, children, ...rest }: PaginationListProps) {
  return (
    <UiList {...rest} className={classes("culmen-pagination__list", className)}>
      {children ??
        (({ items }) => (
          <>
            <Item>
              <Previous />
            </Item>
            {items.map((entry) => (
              <Item key={entry}>
                {typeof entry === "number" ? <Link page={entry} /> : <Ellipsis />}
              </Item>
            ))}
            <Item>
              <Next />
            </Item>
          </>
        ))}
    </UiList>
  );
}
