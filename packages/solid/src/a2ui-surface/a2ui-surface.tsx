import { For, createMemo, omit } from "solid-js";
import { dynamic, type JSX } from "@solidjs/web";
import {
  createA2uiAction,
  resolveA2uiNode,
  type A2uiAction,
  type A2uiNode,
  type A2uiSurface as A2uiSurfaceModel,
  type A2uiValue,
} from "@culmen/core/adapters/a2ui";
import { Button } from "../button/button.tsx";
import { Card } from "../card/card.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { Separator } from "../separator/separator.tsx";
import { TextField } from "../text-field/text-field.tsx";

export interface A2uiRendererProps {
  node: A2uiNode;
  child: JSX.Element;
  children: JSX.Element;
  setValue: (prop: string, value: A2uiValue) => void;
  dispatch: () => void;
}

export type A2uiRenderer = (props: A2uiRendererProps) => JSX.Element;

export type A2uiCatalog = Readonly<Record<string, A2uiRenderer>>;

const text = (value: unknown) =>
  typeof value === "string" || typeof value === "number" ? String(value) : "";

const key = (node: A2uiNode) => `${node.id}@${node.scope}`;

const option = (value: unknown) => (typeof value === "string" ? value : undefined);

const headings = new Set(["h1", "h2", "h3", "h4", "h5"]);

const buttonVariants: Readonly<Record<string, "solid" | "outline" | "ghost">> = {
  primary: "solid",
  borderless: "ghost",
};

const imageVariants = new Set([
  "icon",
  "avatar",
  "smallFeature",
  "mediumFeature",
  "largeFeature",
  "header",
]);

const flex = (name: string) => (props: A2uiRendererProps) => (
  <div
    class={`culmen-a2ui-surface__${name}`}
    data-justify={option(props.node.props["justify"])}
    data-align={option(props.node.props["align"])}
  >
    {props.children}
  </div>
);

function List(props: A2uiRendererProps) {
  return (
    <div
      class="culmen-a2ui-surface__list"
      data-direction={props.node.props["direction"] === "horizontal" ? "horizontal" : "vertical"}
      data-align={option(props.node.props["align"])}
    >
      {props.children}
    </div>
  );
}

function Text(props: A2uiRendererProps) {
  const variant = () => option(props.node.props["variant"]) ?? "body";
  const Tag = dynamic(() => (headings.has(variant()) ? variant() : "span"));
  return (
    <Tag class="culmen-a2ui-surface__text" data-variant={variant()}>
      {text(props.node.props["text"])}
    </Tag>
  );
}

export const a2uiBasicCatalog: A2uiCatalog = {
  Text,
  Row: flex("row"),
  Column: flex("column"),
  List,
  Card: (props) => <Card.Root class="culmen-a2ui-surface__card">{props.child}</Card.Root>,
  Divider: (props) => (
    <Separator orientation={props.node.props["axis"] === "vertical" ? "vertical" : "horizontal"} />
  ),
  Button: (props) => (
    <Button
      variant={buttonVariants[text(props.node.props["variant"])] ?? "outline"}
      onClick={() => props.dispatch()}
    >
      {props.child}
    </Button>
  ),
  CheckBox: (props) => (
    <Checkbox
      checked={props.node.props["value"] === true}
      onCheckedChange={(checked) => props.setValue("value", checked)}
    >
      {text(props.node.props["label"])}
    </Checkbox>
  ),
  TextField: (props) => (
    <TextField
      label={text(props.node.props["label"])}
      type={props.node.props["variant"] === "obscured" ? "password" : "text"}
      inputmode={props.node.props["variant"] === "number" ? "decimal" : undefined}
      value={text(props.node.props["value"])}
      onValueChange={(value) => props.setValue("value", value)}
    />
  ),
  Image: (props) => (
    <img
      class="culmen-a2ui-surface__image"
      src={text(props.node.props["url"])}
      alt={text(props.node.props["description"])}
      data-fit={option(props.node.props["fit"]) ?? "fill"}
      data-variant={
        imageVariants.has(text(props.node.props["variant"]))
          ? text(props.node.props["variant"])
          : "mediumFeature"
      }
    />
  ),
};

export interface A2uiSurfaceProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  surface: A2uiSurfaceModel;
  catalog?: A2uiCatalog;
  onDataChange?: (path: string, value: A2uiValue) => void;
  onAction?: (action: A2uiAction) => void;
}

export function A2uiSurface(props: A2uiSurfaceProps) {
  const rest = omit(props, "surface", "catalog", "onDataChange", "onAction", "class");
  const root = createMemo(() => resolveA2uiNode(props.surface));

  function View(view: { node: A2uiNode }) {
    const Renderer = dynamic(() => (props.catalog ?? a2uiBasicCatalog)[view.node.component]);
    return (
      <Renderer
        node={view.node}
        child={
          <For each={view.node.child ? [view.node.child] : []} keyed={key}>
            {(child) => <View node={child()} />}
          </For>
        }
        children={
          <For each={view.node.children} keyed={key}>
            {(child) => <View node={child()} />}
          </For>
        }
        setValue={(prop: string, value: A2uiValue) => {
          const path = view.node.bindings[prop];
          if (path !== undefined) props.onDataChange?.(path, value);
        }}
        dispatch={() => {
          const action = createA2uiAction(props.surface, view.node);
          if (action) props.onAction?.(action);
        }}
      />
    );
  }

  return (
    <div {...rest} class={["culmen-a2ui-surface", props.class]} data-surface-id={props.surface.id}>
      <For each={root() ? [root()!] : []} keyed={key}>
        {(node) => <View node={node()} />}
      </For>
    </div>
  );
}
