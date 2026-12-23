import { createMemo, createSignal, For, Show, type Component } from "solid-js";
import { Dynamic, dynamic, type JSX } from "@solidjs/web";
import { sourceLink, type ChangeDetails } from "@culmen/core";
import { parseMarkdown } from "@culmen/core/markdown";
import {
  a2uiBasicCatalogId,
  a2uiBasicLogics,
  a2uiIcon,
  toA2uiBoolean,
  toA2uiText as text,
  type A2uiMediaKind,
  type A2uiNode,
} from "@culmen/core/adapters/a2ui";
import { Button } from "../button/button.tsx";
import { Card } from "../card/card.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { Icon } from "../icon/icon.tsx";
import { Link } from "../link/link.tsx";
import { Inlines, Markdown } from "../markdown/markdown.tsx";
import { RadioGroup } from "../radio-group/radio-group.tsx";
import { Separator } from "../separator/separator.tsx";
import { Slider } from "../slider/slider.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { loadA2uiRenderer } from "./load-renderer.tsx";
import type { ModalDialogProps } from "./modal-dialog.tsx";
import { accessibleName, record, records } from "./node.ts";
import {
  number,
  Surface,
  type A2uiCatalog,
  type A2uiCatalogs,
  type A2uiRendererProps,
  type SurfaceProps,
} from "./surface.tsx";

export type { A2uiCatalog, A2uiCatalogs, A2uiRenderer, A2uiRendererProps } from "./surface.tsx";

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

let loadingDialog: Promise<Component<ModalDialogProps>> | undefined;

const loadDialog = () =>
  (loadingDialog ??= import("./modal-dialog.tsx").then(
    ({ ModalDialog }) => ModalDialog,
    (error: unknown) => {
      loadingDialog = undefined;
      throw error;
    },
  ));

const prepareDialog = () => void loadDialog().catch(() => undefined);

function Modal(props: A2uiRendererProps) {
  const [open, setOpen] = createSignal(false);
  const [Loaded, setLoaded] = createSignal<Component<ModalDialogProps>>();
  const show = () => {
    setOpen(true);
    loadDialog().then(
      (dialog) => setLoaded(() => dialog),
      (error: unknown) => {
        setOpen(false);
        reportError(error);
      },
    );
  };
  const cancel = () => {
    if (!Loaded()) setOpen(false);
  };
  return (
    <>
      <span
        class="culmen-a2ui-surface__trigger"
        onPointerEnter={prepareDialog}
        onFocusIn={prepareDialog}
        onFocusOut={(event) => {
          if (event.relatedTarget !== null) cancel();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") cancel();
        }}
        onClick={show}
      >
        {props.slot("trigger")}
      </span>
      <Show when={Loaded()}>
        {(ready) => (
          <Dynamic
            component={ready()}
            open={open()}
            onOpenChange={setOpen}
            label={accessibleName(props.node)}
          >
            {props.slot("content")}
          </Dynamic>
        )}
      </Show>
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
  Tabs: loadA2uiRenderer(async () => (await import("./tabs-view.tsx")).TabsView),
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
export interface A2uiSurfaceProps extends Omit<SurfaceProps, "catalogs"> {
  catalogs?: A2uiCatalogs;
}

export function A2uiSurface(props: A2uiSurfaceProps) {
  return <Surface {...props} catalogs={props.catalogs ?? a2uiCatalogs} />;
}
