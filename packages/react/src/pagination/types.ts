import type {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationPrevious,
} from "@ui-sdk/react/pagination";
import type { ComponentProps } from "react";
import type { Classed } from "../classes.ts";

export type PaginationRootProps = Classed<ComponentProps<typeof Pagination>>;
export type PaginationListProps = Classed<ComponentProps<typeof PaginationList>>;
export type PaginationItemProps = Classed<ComponentProps<typeof PaginationItem>>;
export type PaginationLinkProps = Classed<ComponentProps<typeof PaginationLink>>;
export type PaginationStepProps = Classed<ComponentProps<typeof PaginationPrevious>>;
export type PaginationEllipsisProps = Classed<ComponentProps<typeof PaginationEllipsis>>;
