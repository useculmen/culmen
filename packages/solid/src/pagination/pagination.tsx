import { paginationMessages } from "@culmen/core";
import { For, omit, Show, type ComponentProps } from "solid-js";
import {
  Pagination as UiPagination,
  PaginationEllipsis as UiPaginationEllipsis,
  PaginationFirst as UiPaginationFirst,
  PaginationItem as UiPaginationItem,
  PaginationLast as UiPaginationLast,
  PaginationLink as UiPaginationLink,
  PaginationList as UiPaginationList,
  PaginationNext as UiPaginationNext,
  PaginationPrevious as UiPaginationPrevious,
} from "@ui-sdk/solid/pagination";
import { useMessages } from "../locale/locale.tsx";
import { attributeChanges } from "../change.ts";

type Classed<P> = Omit<P, "class"> & { class?: string };

export type PaginationRootProps = Classed<ComponentProps<typeof UiPagination>>;
export type PaginationListProps = Classed<ComponentProps<typeof UiPaginationList>>;
export type PaginationItemProps = Classed<ComponentProps<typeof UiPaginationItem>>;
export type PaginationLinkProps = Classed<ComponentProps<typeof UiPaginationLink>>;
export type PaginationStepProps = Classed<ComponentProps<typeof UiPaginationPrevious>>;
export type PaginationEllipsisProps = Classed<ComponentProps<typeof UiPaginationEllipsis>>;

function Root(props: PaginationRootProps) {
  const { t } = useMessages(paginationMessages);
  const rest = omit(attributeChanges(props, "onPageChange"), "class");
  return (
    <UiPagination
      aria-label={t("pagination.label")}
      {...rest}
      class={["culmen-pagination", props.class]}
    />
  );
}

function Item(props: PaginationItemProps) {
  const rest = omit(props, "class");
  return <UiPaginationItem {...rest} class={["culmen-pagination__item", props.class]} />;
}

function Link(props: PaginationLinkProps) {
  const { t } = useMessages(paginationMessages);
  const rest = omit(props, "class");
  return (
    <UiPaginationLink
      aria-label={t("pagination.page", { page: props.page })}
      {...rest}
      class={["culmen-pagination__link", props.class]}
    />
  );
}

function Previous(props: PaginationStepProps) {
  const { t } = useMessages(paginationMessages);
  const rest = omit(props, "class", "children");
  return (
    <UiPaginationPrevious
      {...rest}
      class={["culmen-pagination__step", props.class]}
      data-step="previous"
    >
      {props.children ?? t("pagination.previous")}
    </UiPaginationPrevious>
  );
}

function Next(props: PaginationStepProps) {
  const { t } = useMessages(paginationMessages);
  const rest = omit(props, "class", "children");
  return (
    <UiPaginationNext {...rest} class={["culmen-pagination__step", props.class]} data-step="next">
      {props.children ?? t("pagination.next")}
    </UiPaginationNext>
  );
}

function First(props: PaginationStepProps) {
  const { t } = useMessages(paginationMessages);
  const rest = omit(props, "class", "children");
  return (
    <UiPaginationFirst {...rest} class={["culmen-pagination__step", props.class]} data-step="first">
      {props.children ?? t("pagination.first")}
    </UiPaginationFirst>
  );
}

function Last(props: PaginationStepProps) {
  const { t } = useMessages(paginationMessages);
  const rest = omit(props, "class", "children");
  return (
    <UiPaginationLast {...rest} class={["culmen-pagination__step", props.class]} data-step="last">
      {props.children ?? t("pagination.last")}
    </UiPaginationLast>
  );
}

function Ellipsis(props: PaginationEllipsisProps) {
  const rest = omit(props, "class");
  return <UiPaginationEllipsis {...rest} class={["culmen-pagination__ellipsis", props.class]} />;
}

function List(props: PaginationListProps) {
  const rest = omit(props, "class", "children");
  return (
    <UiPaginationList {...rest} class={["culmen-pagination__list", props.class]}>
      {props.children ??
        ((state) => (
          <>
            <Item>
              <Previous />
            </Item>
            <For each={state.items}>
              {(entry) => (
                <Item>
                  <Show when={typeof entry === "number"} fallback={<Ellipsis />}>
                    <Link page={entry as number} />
                  </Show>
                </Item>
              )}
            </For>
            <Item>
              <Next />
            </Item>
          </>
        ))}
    </UiPaginationList>
  );
}

export const Pagination = { Root, List, Item, Link, Previous, Next, First, Last, Ellipsis };
