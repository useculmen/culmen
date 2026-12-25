import { children, createEffect, createMemo, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { sharedConfig } from "solid-js/internal";
import { arriveAtPage, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/page-header";
import { isShown } from "../shown.ts";

type PageHeaderSpecProps = SpecProps<typeof spec>;

export interface PageHeaderProps
  extends
    PageHeaderSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, "title" | "children" | keyof PageHeaderSpecProps> {
  title: string;
  description?: JSX.Element;
  status?: JSX.Element;
  breadcrumb?: JSX.Element;
  start?: JSX.Element;
  children?: JSX.Element;
  actions?: JSX.Element;
  documentTitle?: string | undefined;
}

export function PageHeader(props: PageHeaderProps) {
  const merged = merge({ focus: true } as const, props);
  const rest = omit(
    merged,
    "title",
    "description",
    "status",
    "breadcrumb",
    "start",
    "children",
    "actions",
    "documentTitle",
    "focus",
    "class",
  );
  const breadcrumb = children(() => merged.breadcrumb);
  const status = children(() => merged.status);
  const description = children(() => merged.description);
  const start = children(() => merged.start);
  const content = children(() => merged.children);
  const actions = children(() => merged.actions);
  let heading!: HTMLDivElement;
  const title = createMemo(() => merged.title);
  const isFromServer = Boolean(sharedConfig.hydrating);
  createEffect(
    () => title(),
    (text) => (text ? arriveAtPage(heading, { moveFocus: merged.focus, isFromServer }) : undefined),
  );
  createEffect(
    createMemo(() => merged.documentTitle),
    (documentTitle) => {
      if (documentTitle === undefined) return;
      const before = document.title;
      document.title = documentTitle;
      return () => {
        if (document.title === documentTitle) document.title = before;
      };
    },
  );
  return (
    <header {...rest} class={["culmen-page-header", merged.class]}>
      <Show when={isShown(breadcrumb())}>
        <div class="culmen-page-header__breadcrumb">{breadcrumb()}</div>
      </Show>
      <Show when={isShown(start())}>
        <div class="culmen-page-header__start">{start()}</div>
      </Show>
      <div ref={heading} class="culmen-page-header__heading">
        <h1 class="culmen-page-header__title" tabindex="-1">
          {merged.title}
        </h1>
        <Show when={isShown(status())}>
          <div class="culmen-page-header__status">{status()}</div>
        </Show>
      </div>
      <Show when={isShown(description())}>
        <div class="culmen-page-header__description">{description()}</div>
      </Show>
      <Show when={isShown(content())}>
        <div class="culmen-page-header__content">{content()}</div>
      </Show>
      <Show when={isShown(actions())}>
        <div class="culmen-page-header__actions">{actions()}</div>
      </Show>
    </header>
  );
}
