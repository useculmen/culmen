import { createEffect, createMemo, createSignal, For, omit, Show } from "solid-js";
import { dynamic, type JSX } from "@solidjs/web";
import { changedBy, createChange, sourceLink, type ChangeDetails } from "@culmen/core";
import { parseMarkdown } from "@culmen/core/markdown";
import {
  a2uiBasicCatalogId,
  a2uiBasicLogics,
  a2uiIcon,
  a2uiMediaUrl,
  resolveA2uiSurface,
  runA2uiAction,
  toA2uiBoolean,
  toA2uiText as text,
  type A2uiCatalogLogic,
  type A2uiMediaKind,
  type A2uiMediaPolicy,
  type A2uiNode,
  type A2uiSurface as A2uiSurfaceModel,
  type A2uiValue,
} from "@culmen/core/adapters/a2ui";
import type { A2uiRendererMessage } from "@culmen/core/adapters/a2ui-messages";
import { Button } from "../button/button.tsx";
import { Card } from "../card/card.tsx";
import { changeFrom } from "../change.ts";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Icon } from "../icon/icon.tsx";
import { Link } from "../link/link.tsx";
import { Inlines, Markdown } from "../markdown/markdown.tsx";
import { RadioGroup } from "../radio-group/radio-group.tsx";
import { Separator } from "../separator/separator.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { Slider } from "../slider/slider.tsx";
import { Tabs } from "../tabs/tabs.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";

export interface A2uiRendererProps {
  node: A2uiNode;
  child: JSX.Element;
  children: JSX.Element;
  slot: (name: string) => JSX.Element;
  errors: readonly string[];
  setValue: (prop: string, value: A2uiValue, details: ChangeDetails) => void;
  dispatch: (event?: Event) => void;
  media: (url: unknown, kind: A2uiMediaKind) => string | undefined;
}

export type A2uiRenderer = (props: A2uiRendererProps) => JSX.Element;

export interface A2uiCatalog extends A2uiCatalogLogic {
  readonly components: Readonly<Record<string, A2uiRenderer>>;
}

export type A2uiCatalogs = Readonly<Record<string, A2uiCatalog>>;

const key = (node: A2uiNode) => `${node.id}@${node.scope}`;

const record = (value: unknown): Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Readonly<Record<string, unknown>>)
    : {};

const records = (value: unknown) => (Array.isArray(value) ? value.map(record) : []);

const number = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

const accessibleName = (node: A2uiNode) => node.accessibility.label;

const fieldLabel = (node: A2uiNode) => text(node.props["label"]) || accessibleName(node);

const groupName = (node: A2uiNode) =>
  accessibleName(node) === undefined
    ? {}
    : ({ role: "group", "aria-label": accessibleName(node) } as const);

const describe = (node: A2uiNode) => accessibleName(node) ?? text(node.props["description"]);

const help = (node: A2uiNode) =>
  node.accessibility.description === undefined
    ? {}
    : { description: node.accessibility.description };

const step = (node: A2uiNode) => {
  const steps = number(node.props["steps"], 0);
  const range = number(node.props["max"], 100) - number(node.props["min"], 0);
  return steps >= 1 && range > 0 ? { step: range / steps } : {};
};

const option = (value: unknown) => (typeof value === "string" ? value : undefined);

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
    {...groupName(props.node)}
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
      {...groupName(props.node)}
      data-direction={props.node.props["direction"] === "horizontal" ? "horizontal" : "vertical"}
      data-align={option(props.node.props["align"])}
    >
      {props.children}
    </div>
  );
}

function Text(props: A2uiRendererProps) {
  const blocks = createMemo(() => parseMarkdown(text(props.node.props["text"])));
  const line = () => {
    const [first, ...others] = blocks();
    if (first === undefined) return { tag: "span", children: [] };
    if (others.length > 0) return undefined;
    if (first.type === "heading") return { tag: `h${first.level}`, children: first.children };
    return first.type === "paragraph" || first.type === "text"
      ? { tag: "span", children: first.children }
      : undefined;
  };
  const variant = () => (props.node.props["variant"] === "caption" ? "caption" : "body");
  const Tag = dynamic(() => line()?.tag ?? "span");
  return (
    <Show
      when={line()}
      fallback={
        <Markdown class="culmen-a2ui-surface__text" data-variant={variant()}>
          {text(props.node.props["text"])}
        </Markdown>
      }
    >
      {(shown) => (
        <Tag class="culmen-a2ui-surface__text" data-variant={variant()}>
          <Inlines nodes={shown().children} />
        </Tag>
      )}
    </Show>
  );
}

function TabsView(props: A2uiRendererProps) {
  const tabs = () => records(props.node.props["tabs"]);
  return (
    <Tabs.Root class="culmen-a2ui-surface__tabs" defaultValue="0">
      <Tabs.List aria-label={accessibleName(props.node) ?? ""}>
        <For each={tabs()} keyed={false}>
          {(tab, index) => <Tabs.Tab value={String(index)}>{text(tab()["title"])}</Tabs.Tab>}
        </For>
      </Tabs.List>
      <For each={tabs()} keyed={false}>
        {(_, index) => (
          <Tabs.Panel value={String(index)}>{props.slot(`tabs/${index}/child`)}</Tabs.Panel>
        )}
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
        <Dialog.Content aria-label={accessibleName(props.node)}>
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
  const toggle = (value: string, checked: boolean, details: ChangeDetails) =>
    props.setValue(
      "value",
      checked ? [...selected(), value] : selected().filter((item) => item !== value),
      details,
    );
  return (
    <Show
      when={props.node.props["variant"] === "multipleSelection"}
      fallback={
        <RadioGroup
          label={fieldLabel(props.node)}
          items={options()}
          value={selected()[0] ?? null}
          invalid={props.errors.length > 0}
          error={props.errors[0]}
          {...help(props.node)}
          onValueChange={(value, details) => props.setValue("value", [value], details)}
        />
      }
    >
      <fieldset class="culmen-a2ui-surface__choices">
        <legend class="culmen-a2ui-surface__legend">{fieldLabel(props.node)}</legend>
        <For each={options()} keyed={(choice) => choice.value}>
          {(choice) => (
            <Checkbox
              checked={selected().includes(choice().value)}
              onCheckedChange={(checked, details) => toggle(choice().value, checked, details)}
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

function TextInput(props: A2uiRendererProps) {
  const variant = () => props.node.props["variant"];
  const shared = () => ({
    label: fieldLabel(props.node),
    placeholder: text(props.node.props["placeholder"]) || undefined,
    value: text(props.node.props["value"]),
    invalid: props.errors.length > 0,
    error: props.errors[0],
    ...help(props.node),
    onValueChange: (value: string, details: ChangeDetails) =>
      props.setValue("value", value, details),
  });
  return (
    <Show
      when={variant() === "longText"}
      fallback={
        <TextField
          {...shared()}
          type={variant() === "obscured" ? "password" : "text"}
          inputmode={variant() === "number" ? "decimal" : undefined}
        />
      }
    >
      <TextArea {...shared()} />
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
      label={fieldLabel(props.node)}
      type={type()}
      min={option(props.node.props["min"])}
      max={option(props.node.props["max"])}
      value={text(props.node.props["value"])}
      invalid={props.errors.length > 0}
      error={props.errors[0]}
      {...help(props.node)}
      onValueChange={(value, details) => props.setValue("value", value, details)}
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

const basicComponents: A2uiCatalog["components"] = {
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
      disabled={!props.node.valid}
      aria-label={accessibleName(props.node)}
      aria-description={props.node.accessibility.description}
      onClick={(event) => props.dispatch(event)}
    >
      {props.child}
    </Button>
  ),
  CheckBox: (props) => (
    <>
      <Checkbox
        checked={toA2uiBoolean(props.node.props["value"])}
        invalid={props.errors.length > 0}
        aria-description={
          [props.errors[0], props.node.accessibility.description].filter(Boolean).join(" ") ||
          undefined
        }
        onCheckedChange={(checked, details) => props.setValue("value", checked, details)}
      >
        {text(props.node.props["label"])}
      </Checkbox>
      <Show when={props.errors[0]}>
        {(error) => <p class="culmen-a2ui-surface__error">{error()}</p>}
      </Show>
    </>
  ),
  TextField: TextInput,
  Image: (props) => (
    <Media host={props} kind="image" label={describe(props.node)}>
      {(src) => (
        <img
          class="culmen-a2ui-surface__image"
          src={src}
          alt={describe(props.node)}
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
          {...(accessibleName(props.node)
            ? ({ role: "img", "aria-label": accessibleName(props.node) } as const)
            : ({ "aria-hidden": "true" } as const))}
          data-icon={option(props.node.props["name"])}
        >
          <path d={option(record(props.node.props["name"])["svgPath"])} />
        </svg>
      }
    >
      {(name) => (
        <Show
          when={accessibleName(props.node)}
          fallback={<Icon icon={name()} size="lg" decorative />}
        >
          {(label) => <Icon icon={name()} size="lg" label={label()} />}
        </Show>
      )}
    </Show>
  ),
  Video: (props) => (
    <Media host={props} kind="video" label={accessibleName(props.node) ?? ""}>
      {(src) => (
        <video
          class="culmen-a2ui-surface__video"
          src={src}
          poster={props.media(props.node.props["posterUrl"], "image")}
          aria-label={accessibleName(props.node)}
          controls
        />
      )}
    </Media>
  ),
  AudioPlayer: (props) => (
    <Media host={props} kind="audio" label={describe(props.node)}>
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
      label={fieldLabel(props.node)}
      min={number(props.node.props["min"], 0)}
      max={number(props.node.props["max"], 100)}
      {...step(props.node)}
      value={number(props.node.props["value"], 0)}
      invalid={props.errors.length > 0}
      error={props.errors[0]}
      {...help(props.node)}
      onValueChange={(value, details) => props.setValue("value", value, details)}
    />
  ),
  DateTimeInput,
};

export const a2uiBasicCatalog: A2uiCatalog = {
  ...a2uiBasicLogics[a2uiBasicCatalogId]!,
  components: basicComponents,
};

export const a2uiCatalogs: A2uiCatalogs = { [a2uiBasicCatalogId]: a2uiBasicCatalog };

const Pending: A2uiRenderer = () => <Skeleton class="culmen-a2ui-surface__pending" shape="text" />;

export interface A2uiSurfaceProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  surface: A2uiSurfaceModel;
  catalogs?: A2uiCatalogs;
  onDataChange?: (path: string, value: A2uiValue, details: ChangeDetails) => void;
  onMessage?: (message: A2uiRendererMessage, details: ChangeDetails) => void;
  agentFunctions?: boolean;
  media?: A2uiMediaPolicy;
  streaming?: boolean;
}

interface Host {
  props: A2uiSurfaceProps;
  catalogs: () => A2uiCatalogs;
  send: (message: A2uiRendererMessage, details: ChangeDetails) => void;
}

function Nodes(nodes: { each: readonly A2uiNode[]; host: Host }) {
  return (
    <For each={nodes.each} keyed={key}>
      {(node) => <Item node={node()} host={nodes.host} />}
    </For>
  );
}

function Item(item: { node: A2uiNode; host: Host }) {
  const weight = () => number(item.node.props["weight"], 0);
  const wraps = () =>
    Object.hasOwn(item.node.props, "weight") ||
    item.node.accessibility.live !== undefined ||
    item.node.accessibility.hidden !== undefined;
  return (
    <Show when={wraps()} fallback={<View node={item.node} host={item.host} />}>
      <div
        class="culmen-a2ui-surface__item"
        style={weight() > 0 ? { flex: `${weight()} 1 0` } : undefined}
        aria-live={item.node.accessibility.live}
        aria-hidden={item.node.accessibility.hidden ? "true" : undefined}
      >
        <View node={item.node} host={item.host} />
      </div>
    </Show>
  );
}

function View(view: { node: A2uiNode; host: Host }) {
  const [touched, setTouched] = createSignal(false);
  const Renderer = dynamic(() => {
    if (view.node.pending) return Pending;
    const components = view.host.catalogs()[view.node.catalogId ?? ""]?.components ?? {};
    return Object.hasOwn(components, view.node.component)
      ? components[view.node.component]
      : undefined;
  });
  return (
    <Renderer
      node={view.node}
      child={<Nodes each={view.node.child ? [view.node.child] : []} host={view.host} />}
      children={<Nodes each={view.node.children} host={view.host} />}
      slot={(name: string) => <Nodes each={view.node.slots[name] ?? []} host={view.host} />}
      errors={touched() ? view.node.errors : []}
      setValue={(prop: string, value: A2uiValue, details: ChangeDetails) => {
        const path = view.node.bindings[prop];
        if (path !== undefined) view.host.props.onDataChange?.(path, value, details);
        if (!details.canceled) setTouched(true);
      }}
      media={(url: unknown, kind: A2uiMediaKind) => a2uiMediaUrl(url, kind, view.host.props.media)}
      dispatch={(event?: Event) => {
        const details = changeFrom("press", event);
        const message = runA2uiAction(view.host.props.surface, view.node, {
          logics: view.host.catalogs(),
          byPerson: changedBy(details) === "person",
        });
        if (message instanceof Promise)
          void message.then((late) => late && view.host.send(late, details));
        else if (message) view.host.send(message, details);
      }}
    />
  );
}

export function A2uiSurface(props: A2uiSurfaceProps) {
  const rest = omit(
    props,
    "surface",
    "catalogs",
    "onDataChange",
    "onMessage",
    "agentFunctions",
    "media",
    "streaming",
    "class",
  );
  const catalogs = createMemo(() => props.catalogs ?? a2uiCatalogs);
  const send: Host["send"] = (message, details) => props.onMessage?.(message, details);
  const host: Host = { props, catalogs, send };
  const view = createMemo(() =>
    resolveA2uiSurface(props.surface, catalogs(), props.streaming === true),
  );
  const root = () => view().root;
  const requests = createMemo(() =>
    props.agentFunctions
      ? [
          ...view().calls,
          ...view().errors.map((error): A2uiRendererMessage => ({ version: "1.0", error })),
        ]
      : [],
  );
  let sent = new Set<string>();
  createEffect(requests, (messages) => {
    const before = sent;
    sent = new Set(messages.map((message) => JSON.stringify(message)));
    for (const message of messages)
      if (!before.has(JSON.stringify(message))) send(message, createChange("evaluate"));
  });
  return (
    <div
      {...rest}
      class={["culmen-a2ui-surface", props.class]}
      data-surface-id={props.surface.id}
      data-streaming={props.streaming ? "" : undefined}
      aria-busy={props.streaming ? "true" : undefined}
    >
      <Nodes each={root() ? [root()!] : []} host={host} />
    </div>
  );
}
