import { merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { breadcrumbMessages, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/breadcrumb";
import { useMessages } from "../locale/locale.tsx";

type BreadcrumbSpecProps = SpecProps<typeof spec>;

export type BreadcrumbSeparator = NonNullable<BreadcrumbSpecProps["separator"]>;

export interface BreadcrumbRootProps
  extends BreadcrumbSpecProps, Omit<JSX.HTMLAttributes<HTMLElement>, keyof BreadcrumbSpecProps> {
  children?: JSX.Element;
}

export interface BreadcrumbItemProps extends Omit<
  JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
  "aria-current"
> {
  current?: boolean;
  switcher?: JSX.Element;
  children?: JSX.Element;
}

function Root(props: BreadcrumbRootProps) {
  const { t } = useMessages(breadcrumbMessages);
  const merged = merge({ separator: "chevron" } as const, props);
  const rest = omit(merged, "separator", "class", "children");
  return (
    <nav
      aria-label={t("breadcrumb.label")}
      {...rest}
      class={["culmen-breadcrumb", merged.class]}
      data-separator={merged.separator}
    >
      <ol class="culmen-breadcrumb__list">{merged.children}</ol>
    </nav>
  );
}

function Item(props: BreadcrumbItemProps) {
  const rest = omit(props, "current", "switcher", "class", "children");
  return (
    <li class="culmen-breadcrumb__item">
      <Show
        when={props.current}
        fallback={
          <a {...rest} class={["culmen-breadcrumb__link", props.class]}>
            {props.children}
          </a>
        }
      >
        <span class={["culmen-breadcrumb__page", props.class]} aria-current="page">
          {props.children}
        </span>
      </Show>
      {props.switcher}
    </li>
  );
}

export const Breadcrumb = { Root, Item };
