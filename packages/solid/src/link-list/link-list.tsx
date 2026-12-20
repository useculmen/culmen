import { omit } from "solid-js";
import type { JSX } from "@solidjs/web";

export type LinkListRootProps = JSX.HTMLAttributes<HTMLUListElement>;

export interface LinkListItemProps extends JSX.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  current?: boolean;
}

function Root(props: LinkListRootProps) {
  const rest = omit(props, "class");
  return <ul {...rest} class={["culmen-link-list", props.class]} />;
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
