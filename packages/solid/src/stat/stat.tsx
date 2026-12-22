import { Show, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/stat";
import { trendingDownIcon, trendingUpIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";

type StatSpecProps = SpecProps<typeof spec>;

export type StatTone = NonNullable<StatSpecProps["tone"]>;

export interface StatRootProps
  extends StatSpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof StatSpecProps> {}

export type StatPartProps = JSX.HTMLAttributes<HTMLDivElement>;

export interface StatLabelProps extends StatPartProps {
  href?: string | undefined;
}

export interface StatChangeProps extends StatPartProps {
  trend?: "up" | "down" | undefined;
}

function Root(props: StatRootProps) {
  const merged = merge({ tone: "neutral" } as const, props);
  const rest = omit(merged, "tone", "class");
  return <div {...rest} class={["culmen-stat", merged.class]} data-tone={merged.tone} />;
}

const trendIcons = { up: trendingUpIcon, down: trendingDownIcon };

function Label(props: StatLabelProps) {
  const rest = omit(props, "href", "class", "children");
  return (
    <div {...rest} class={["culmen-stat__label", props.class]}>
      <Show when={props.href !== undefined} fallback={props.children}>
        <a class="culmen-stat__link" href={props.href}>
          {props.children}
        </a>
      </Show>
    </div>
  );
}

function Change(props: StatChangeProps) {
  const rest = omit(props, "trend", "class", "children");
  return (
    <div {...rest} class={["culmen-stat__change", props.class]}>
      <Show when={props.trend}>
        {(trend) => <Icon icon={trendIcons[trend()]} class="culmen-stat__icon" decorative />}
      </Show>
      {props.children}
    </div>
  );
}

const part = (name: string) => (props: StatPartProps) => {
  const rest = omit(props, "class");
  return <div {...rest} class={[name, props.class]} />;
};

export const Stat = {
  Root,
  Label,
  Value: part("culmen-stat__value"),
  Change,
};
