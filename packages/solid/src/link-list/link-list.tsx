import { omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/link-list";

type LinkListSpecProps = SpecProps<typeof spec>;

export interface LinkListRootProps
  extends LinkListSpecProps, Omit<JSX.HTMLAttributes<HTMLUListElement>, keyof LinkListSpecProps> {}

export interface LinkListItemProps extends JSX.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  current?: boolean;
}

function Root(props: LinkListRootProps) {
  const rest = omit(props, "virtual", "class");
  return (
    <ul
      {...rest}
      class={["culmen-link-list", props.class]}
      data-virtual={props.virtual ? "" : undefined}
    />
  );
}

function Item(props: LinkListItemProps) {
  const rest = omit(props, "current", "class");
  return (
    <li class="culmen-link-list__item">
      <a
        {...rest}
        class={["culmen-link-list__link", props.class]}
        aria-current={props.current ? "true" : undefined}
      />
    </li>
  );
}

export const LinkList = { Root, Item };
