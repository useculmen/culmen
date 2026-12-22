import { For, Show, createMemo, createSignal, omit } from "solid-js";
import { dynamic, type JSX } from "@solidjs/web";
import { sourceLink } from "@culmen/core";
import {
  a2uiIcon,
  a2uiMediaUrl,
  createA2uiAction,
  resolveA2uiNode,
  runA2uiLocalAction,
  type A2uiAction,
  type A2uiFunctions,
  type A2uiMediaKind,
  type A2uiMediaPolicy,
  type A2uiNode,
  type A2uiSurface as A2uiSurfaceModel,
  type A2uiValue,
} from "@culmen/core/adapters/a2ui";
import { Button } from "../button/button.tsx";
import { Card } from "../card/card.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Icon } from "../icon/icon.tsx";
import { Link } from "../link/link.tsx";
import { RadioGroup } from "../radio-group/radio-group.tsx";
import { Separator } from "../separator/separator.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { Slider } from "../slider/slider.tsx";
import { Tabs } from "../tabs/tabs.tsx";
import { TextField } from "../text-field/text-field.tsx";

export interface A2uiRendererProps {
  node: A2uiNode;
  child: JSX.Element;
  children: JSX.Element;
  slot: (name: string) => JSX.Element;
  errors: readonly string[];
  setValue: (prop: string, value: A2uiValue) => void;
  dispatch: () => void;
  media: (url: unknown, kind: A2uiMediaKind) => string | undefined;
}

export type A2uiRenderer = (props: A2uiRendererProps) => JSX.Element;

export type A2uiCatalog = Readonly<Record<string, A2uiRenderer>>;

const text = (value: unknown) =>
  typeof value === "string" || typeof value === "number" ? String(value) : "";

const key = (node: A2uiNode) => `${node.id}@${node.scope}`;

const record = (value: unknown): Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Readonly<Record<string, unknown>>)
    : {};

const records = (value: unknown) => (Array.isArray(value) ? value.map(record) : []);

const number = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

const accessibleName = (node: A2uiNode) => text(record(node.props["accessibility"])["label"]);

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

function TabsView(props: A2uiRendererProps) {
  const tabs = () => records(props.node.props["tabs"]);
  return (
    <Tabs.Root class="culmen-a2ui-surface__tabs" defaultValue="0">
      <Tabs.List aria-label={accessibleName(props.node)}>
        <For each={tabs()} keyed={false}>
          {(tab, index) => <Tabs.Tab value={String(index)}>{text(tab()["title"])}</Tabs.Tab>}
        </For>
      </Tabs.List>
      <For each={tabs()} keyed={false}>
        {(_, index) => <Tabs.Panel value={String(index)}>{props.slot(`tabs/${index}`)}</Tabs.Panel>}
      </For>
    </Tabs.Root>
  );
}

function Modal(props: A2uiRendererProps) {
  const [open, setOpen] = createSignal(false);
  return (
    <>
      <span class="culmen-a2ui-surface__trigger" onClick={() => setOpen(true)}>
        {props.slot("trigger")}
      </span>
      <Dialog.Root open={open()} onOpenChange={(next) => setOpen(next)}>
        <Dialog.Content aria-label={accessibleName(props.node) || undefined}>
          {props.slot("content")}
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}

function ChoicePicker(props: A2uiRendererProps) {
  const options = () =>
    records(props.node.props["options"]).map((entry) => ({
      value: text(entry["value"]),
      label: text(entry["label"]),
    }));
  const selected = () => {
    const value = props.node.props["value"];
    return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
  };
  const toggle = (value: string, checked: boolean) =>
    props.setValue(
      "value",
      checked ? [...selected(), value] : selected().filter((item) => item !== value),
    );
  return (
    <Show
      when={props.node.props["variant"] === "multipleSelection"}
      fallback={
        <RadioGroup
          label={text(props.node.props["label"])}
          items={options()}
          value={selected()[0] ?? null}
          invalid={props.errors.length > 0}
          error={props.errors[0]}
          onValueChange={(value) => props.setValue("value", [value])}
        />
      }
    >
      <fieldset class="culmen-a2ui-surface__choices">
        <legend class="culmen-a2ui-surface__legend">{text(props.node.props["label"])}</legend>
        <For each={options()} keyed={(choice) => choice.value}>
          {(choice) => (
            <Checkbox
              checked={selected().includes(choice().value)}
              onCheckedChange={(checked) => toggle(choice().value, checked)}
            >
              {choice().label}
            </Checkbox>
          )}
        </For>
        <Show when={props.errors[0]}>
          {(error) => <p class="culmen-a2ui-surface__error">{error()}</p>}
        </Show>
      </fieldset>
    </Show>
  );
}

function DateTimeInput(props: A2uiRendererProps) {
  const type = () => {
    const date = props.node.props["enableDate"] === true;
    const time = props.node.props["enableTime"] === true;
    if (date && time) return "datetime-local";
    return time ? "time" : "date";
  };
  return (
    <TextField
      label={text(props.node.props["label"])}
      type={type()}
      min={option(props.node.props["min"])}
      max={option(props.node.props["max"])}
      value={text(props.node.props["value"])}
      invalid={props.errors.length > 0}
      error={props.errors[0]}
      onValueChange={(value) => props.setValue("value", value)}
    />
  );
}

function Media(props: {
  host: A2uiRendererProps;
  kind: A2uiMediaKind;
  label: string;
  children: (src: string) => JSX.Element;
}) {
  const url = () => text(props.host.node.props["url"]);
  const link = () => sourceLink(url());
  return (
    <Show
      when={props.host.media(url(), props.kind)}
      fallback={
        <Show when={link().href} fallback={<span>{props.label}</span>}>
          {(href) => (
            <Link href={href()} target="_blank" rel="noopener noreferrer">
              {props.label || link().host}
            </Link>
          )}
        </Show>
      }
    >
      {(src) => props.children(src())}
    </Show>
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
      disabled={props.node.errors.length > 0}
      onClick={() => props.dispatch()}
    >
      {props.child}
    </Button>
  ),
  CheckBox: (props) => (
    <Checkbox
      checked={props.node.props["value"] === true}
      invalid={props.errors.length > 0}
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
      invalid={props.errors.length > 0}
      error={props.errors[0]}
      onValueChange={(value) => props.setValue("value", value)}
    />
  ),
  Image: (props) => (
    <Media host={props} kind="image" label={text(props.node.props["description"])}>
      {(src) => (
        <img
          class="culmen-a2ui-surface__image"
          src={src}
          alt={text(props.node.props["description"])}
          data-fit={option(props.node.props["fit"]) ?? "fill"}
          data-variant={
            imageVariants.has(text(props.node.props["variant"]))
              ? text(props.node.props["variant"])
              : "mediumFeature"
          }
        />
      )}
    </Media>
  ),
  Icon: (props) => (
    <Show
      when={a2uiIcon(props.node.props["name"])}
      fallback={
        <svg
          class="culmen-a2ui-surface__icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
          data-icon={option(props.node.props["name"])}
        >
          <path d={option(record(props.node.props["name"])["svgPath"])} />
        </svg>
      }
    >
      {(name) => <Icon icon={name()} size="lg" decorative />}
    </Show>
  ),
  Video: (props) => (
    <Media host={props} kind="video" label={accessibleName(props.node)}>
      {(src) => (
        <video
          class="culmen-a2ui-surface__video"
          src={src}
          aria-label={accessibleName(props.node) || undefined}
          controls
        />
      )}
    </Media>
  ),
  AudioPlayer: (props) => (
    <Media host={props} kind="audio" label={text(props.node.props["description"])}>
      {(src) => (
        <audio
          class="culmen-a2ui-surface__audio"
          src={src}
          aria-label={text(props.node.props["description"]) || undefined}
          controls
        />
      )}
    </Media>
  ),
  Tabs: TabsView,
  Modal,
  ChoicePicker,
  Slider: (props) => (
    <Slider
      label={text(props.node.props["label"])}
      min={number(props.node.props["min"], 0)}
      max={number(props.node.props["max"], 100)}
      value={number(props.node.props["value"], 0)}
      invalid={props.errors.length > 0}
      error={props.errors[0]}
      onValueChange={(value) => props.setValue("value", value)}
    />
  ),
  DateTimeInput,
};

const Pending: A2uiRenderer = () => <Skeleton class="culmen-a2ui-surface__pending" shape="text" />;

export interface A2uiSurfaceProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  surface: A2uiSurfaceModel;
  catalog?: A2uiCatalog;
  onDataChange?: (path: string, value: A2uiValue) => void;
  onAction?: (action: A2uiAction) => void;
  functions?: A2uiFunctions;
  actions?: A2uiFunctions;
  media?: A2uiMediaPolicy;
  streaming?: boolean;
}

function Nodes(nodes: { each: readonly A2uiNode[]; host: A2uiSurfaceProps }) {
  return (
    <For each={nodes.each} keyed={key}>
      {(node) => <View node={node()} host={nodes.host} />}
    </For>
  );
}

function View(view: { node: A2uiNode; host: A2uiSurfaceProps }) {
  const [touched, setTouched] = createSignal(false);
  const Renderer = dynamic(() =>
    view.node.pending ? Pending : (view.host.catalog ?? a2uiBasicCatalog)[view.node.component],
  );
  return (
    <Renderer
      node={view.node}
      child={<Nodes each={view.node.child ? [view.node.child] : []} host={view.host} />}
      children={<Nodes each={view.node.children} host={view.host} />}
      slot={(name: string) => {
        const slotted = () => view.node.slots[name];
        return <Nodes each={slotted() ? [slotted()!] : []} host={view.host} />;
      }}
      errors={touched() ? view.node.errors : []}
      setValue={(prop: string, value: A2uiValue) => {
        setTouched(true);
        const path = view.node.bindings[prop];
        if (path !== undefined) view.host.onDataChange?.(path, value);
      }}
      media={(url: unknown, kind: A2uiMediaKind) => a2uiMediaUrl(url, kind, view.host.media)}
      dispatch={() => {
        const action = createA2uiAction(
          view.host.surface,
          view.node,
          new Date(),
          view.host.functions,
        );
        if (action) view.host.onAction?.(action);
        else
          runA2uiLocalAction(view.host.surface, view.node, view.host.functions, view.host.actions);
      }}
    />
  );
}

export function A2uiSurface(props: A2uiSurfaceProps) {
  const rest = omit(
    props,
    "surface",
    "catalog",
    "onDataChange",
    "onAction",
    "functions",
    "actions",
    "media",
    "streaming",
    "class",
  );
  const root = createMemo(() =>
    resolveA2uiNode(props.surface, props.functions, props.streaming === true),
  );
  return (
    <div
      {...rest}
      class={["culmen-a2ui-surface", props.class]}
      data-surface-id={props.surface.id}
      data-streaming={props.streaming ? "" : undefined}
      aria-busy={props.streaming ? "true" : undefined}
    >
      <Nodes each={root() ? [root()!] : []} host={props} />
    </div>
  );
}
