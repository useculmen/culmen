import { children, Show, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/stat";
import { trendingDownIcon, trendingUpIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { isShown } from "../shown.ts";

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

const parts = { Root, Label, Value: part("culmen-stat__value"), Change };

export interface StatProps extends Omit<StatRootProps, "children"> {
  label: JSX.Element;
  value: JSX.Element;
  change?: JSX.Element;
  trend?: "up" | "down" | undefined;
  href?: string | undefined;
}

function WholeStat(props: StatProps) {
  const rest = omit(props, "label", "value", "change", "trend", "href");
  const change = children(() => props.change);
  return (
    <Root {...rest}>
      <Label href={props.href}>{props.label}</Label>
      <parts.Value>{props.value}</parts.Value>
      <Show when={isShown(change())}>
        <Change trend={props.trend}>{change()}</Change>
      </Show>
    </Root>
  );
}

export const Stat = Object.assign(WholeStat, parts);
