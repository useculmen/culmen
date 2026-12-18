import { omit } from "solid-js";
import type { JSX } from "@solidjs/web";

export interface InlineCitationProps extends Omit<
  JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
  "href" | "onClick"
> {
  href: `#${string}`;
  "aria-label": string;
  children: JSX.Element;
}

const reveal = (event: MouseEvent, href: string) => {
  const target = document.getElementById(decodeURIComponent(href.slice(1)));
  if (!target) return;
  event.preventDefault();
  const disclosure = target.closest("details");
  if (disclosure) disclosure.open = true;
  const focusable = target.querySelector<HTMLElement>("a[href]") ?? target;
  focusable.focus();
  focusable.scrollIntoView({ block: "nearest" });
};

export function InlineCitation(props: InlineCitationProps) {
  const rest = omit(props, "class", "children");
  return (
    <a
      {...rest}
      class={["culmen-citation", props.class]}
      onClick={(event) => reveal(event, props.href)}
    >
      {props.children}
    </a>
  );
}
