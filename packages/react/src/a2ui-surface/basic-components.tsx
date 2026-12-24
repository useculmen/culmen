"use client";

import { sourceLink, type ChangeDetails } from "@culmen/core";
import {
  a2uiIcon,
  toA2uiBoolean,
  toA2uiText as text,
  type A2uiMediaKind,
  type A2uiNode,
} from "@culmen/core/adapters/a2ui";
import { parseMarkdown, type MarkdownBlock } from "@culmen/core/markdown";
import { useMemo, useState, type ComponentType, type ReactNode } from "react";
import { Button as CulmenButton } from "../button/button.tsx";
import { Card as CulmenCard } from "../card/index.ts";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { Icon as CulmenIcon } from "../icon/icon.tsx";
import { Link } from "../link/link.tsx";
import { Inlines, Markdown } from "../markdown/markdown.tsx";
import { RadioGroup } from "../radio-group/radio-group.tsx";
import { Separator } from "../separator/separator.tsx";
import { Slider as CulmenSlider } from "../slider/slider.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField as CulmenTextField } from "../text-field/text-field.tsx";
import { loadA2uiRenderer } from "./load-renderer.tsx";
import type { ModalDialogProps } from "./modal-dialog.tsx";
import { accessibleName, number, record, records } from "./node.ts";
import type { A2uiRendererProps } from "./types.ts";
import { useValue } from "./use-value.ts";

const fieldLabel = (node: A2uiNode) => text(node.props["label"]) || accessibleName(node);

const groupName = (node: A2uiNode) =>
  accessibleName(node) === undefined
    ? {}
    : ({ role: "group", "aria-label": accessibleName(node) } as const);

const describe = (node: A2uiNode) => accessibleName(node) ?? text(node.props["description"]);

const fieldText = (node: A2uiNode, errors: readonly string[]) => ({
  label: fieldLabel(node),
  invalid: errors.length > 0,
  error: errors[0],
  ...(node.accessibility.description === undefined
    ? {}
    : { description: node.accessibility.description }),
});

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

function Flex({ node, children, name }: A2uiRendererProps & { name: string }) {
  return (
    <div
      className={`culmen-a2ui-surface__${name}`}
      {...groupName(node)}
      data-justify={option(node.props["justify"])}
      data-align={option(node.props["align"])}
    >
      {children}
    </div>
  );
}

export function Row(props: A2uiRendererProps) {
  return <Flex {...props} name="row" />;
}

export function Column(props: A2uiRendererProps) {
  return <Flex {...props} name="column" />;
}

export function List({ node, children }: A2uiRendererProps) {
  return (
    <div
      className="culmen-a2ui-surface__list"
      {...groupName(node)}
      data-direction={node.props["direction"] === "horizontal" ? "horizontal" : "vertical"}
      data-align={option(node.props["align"])}
    >
      {children}
    </div>
  );
}

const lineOf = ([first, ...others]: readonly MarkdownBlock[]) => {
  if (first === undefined) return { Tag: "span", nodes: [] } as const;
  if (others.length > 0) return undefined;
  if (first.type === "heading") return { Tag: `h${first.level}`, nodes: first.children } as const;
  return first.type === "paragraph" || first.type === "text"
    ? ({ Tag: "span", nodes: first.children } as const)
    : undefined;
};

export function Text({ node }: A2uiRendererProps) {
  const given = text(node.props["text"]);
  const line = useMemo(() => lineOf(parseMarkdown(given)), [given]);
  const look = {
    className: "culmen-a2ui-surface__text",
    "data-variant": node.props["variant"] === "caption" ? "caption" : "body",
  };
  if (!line) return <Markdown {...look}>{given}</Markdown>;
  const { Tag, nodes } = line;
  return (
    <Tag {...look}>
      <Inlines nodes={nodes} />
    </Tag>
  );
}

export function Card({ child }: A2uiRendererProps) {
  return <CulmenCard.Root className="culmen-a2ui-surface__card">{child}</CulmenCard.Root>;
}

export function Divider({ node }: A2uiRendererProps) {
  return <Separator orientation={node.props["axis"] === "vertical" ? "vertical" : "horizontal"} />;
}

export function Button({ node, child, dispatch }: A2uiRendererProps) {
  return (
    <CulmenButton
      variant={buttonVariants[text(node.props["variant"])] ?? "outline"}
      disabled={!node.valid}
      aria-label={accessibleName(node)}
      aria-description={node.accessibility.description}
      onClick={dispatch}
    >
      {child}
    </CulmenButton>
  );
}

let loadingDialog: Promise<ComponentType<ModalDialogProps>> | undefined;

const loadDialog = () =>
  (loadingDialog ??= import("./modal-dialog.tsx").then(
    ({ ModalDialog }) => ModalDialog,
    (error: unknown) => {
      loadingDialog = undefined;
      throw error;
    },
  ));

const prepareDialog = () => void loadDialog().catch(() => undefined);

export function Modal({ node, slot }: A2uiRendererProps) {
  const [isOpen, setOpen] = useState(false);
  const [Loaded, setLoaded] = useState<ComponentType<ModalDialogProps>>();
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
    if (!Loaded) setOpen(false);
  };
  return (
    <>
      <span
        className="culmen-a2ui-surface__trigger"
        onPointerEnter={prepareDialog}
        onFocus={prepareDialog}
        onBlur={(event) => {
          if (event.relatedTarget !== null) cancel();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") cancel();
        }}
        onClick={show}
      >
        {slot("trigger")}
      </span>
      {Loaded && (
        <Loaded open={isOpen} onOpenChange={setOpen} label={accessibleName(node)}>
          {slot("content")}
        </Loaded>
      )}
    </>
  );
}

export const Tabs = loadA2uiRenderer(async () => (await import("./tabs-view.tsx")).TabsView);

export function CheckBox({ node, errors, setValue }: A2uiRendererProps) {
  const [value, change] = useValue({ node, setValue });
  return (
    <>
      <Checkbox
        checked={toA2uiBoolean(value)}
        invalid={errors.length > 0}
        aria-description={
          [errors[0], node.accessibility.description].filter(Boolean).join(" ") || undefined
        }
        onCheckedChange={change}
      >
        {text(node.props["label"])}
      </Checkbox>
      {errors[0] && <p className="culmen-a2ui-surface__error">{errors[0]}</p>}
    </>
  );
}

export function ChoicePicker({ node, errors, setValue }: A2uiRendererProps) {
  const [value, change] = useValue({ node, setValue });
  const given = node.props["options"];
  const options = useMemo(
    () =>
      records(given).map((entry) => ({ value: text(entry["value"]), label: text(entry["label"]) })),
    [given],
  );
  const selected = Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
  if (node.props["variant"] !== "multipleSelection")
    return (
      <RadioGroup
        {...fieldText(node, errors)}
        items={options}
        value={selected[0] ?? null}
        onValueChange={(next, details) => change([next], details)}
      />
    );
  const toggle = (choice: string, isChecked: boolean, details: ChangeDetails) =>
    change(isChecked ? [...selected, choice] : selected.filter((item) => item !== choice), details);
  return (
    <fieldset className="culmen-a2ui-surface__choices">
      <legend className="culmen-a2ui-surface__legend">{fieldLabel(node)}</legend>
      {options.map((choice) => (
        <Checkbox
          key={choice.value}
          checked={selected.includes(choice.value)}
          onCheckedChange={(isChecked, details) => toggle(choice.value, isChecked, details)}
        >
          {choice.label}
        </Checkbox>
      ))}
      {errors[0] && <p className="culmen-a2ui-surface__error">{errors[0]}</p>}
    </fieldset>
  );
}

export function TextField({ node, errors, setValue }: A2uiRendererProps) {
  const [value, change] = useValue({ node, setValue });
  const variant = node.props["variant"];
  const field = {
    ...fieldText(node, errors),
    placeholder: text(node.props["placeholder"]) || undefined,
    value: text(value),
    onValueChange: change,
  };
  if (variant === "longText") return <TextArea {...field} />;
  return (
    <CulmenTextField
      {...field}
      type={variant === "obscured" ? "password" : "text"}
      inputMode={variant === "number" ? "decimal" : undefined}
    />
  );
}

export function Slider({ node, errors, setValue }: A2uiRendererProps) {
  const [value, change] = useValue({ node, setValue });
  return (
    <CulmenSlider
      {...fieldText(node, errors)}
      min={number(node.props["min"], 0)}
      max={number(node.props["max"], 100)}
      {...step(node)}
      value={number(value, 0)}
      onValueChange={change}
    />
  );
}

const dateType = (node: A2uiNode) => {
  const hasDate = node.props["enableDate"] === true;
  const hasTime = node.props["enableTime"] === true;
  if (hasDate && hasTime) return "datetime-local";
  return hasTime ? "time" : "date";
};

export function DateTimeInput({ node, errors, setValue }: A2uiRendererProps) {
  const [value, change] = useValue({ node, setValue });
  return (
    <CulmenTextField
      {...fieldText(node, errors)}
      type={dateType(node)}
      min={option(node.props["min"])}
      max={option(node.props["max"])}
      value={text(value)}
      onValueChange={change}
    />
  );
}

function Media({
  node,
  media,
  kind,
  label,
  children,
}: Pick<A2uiRendererProps, "node" | "media"> & {
  kind: A2uiMediaKind;
  label: string;
  children: (src: string) => ReactNode;
}) {
  const url = text(node.props["url"]);
  const src = media(url, kind);
  if (src) return children(src);
  const { href, host } = sourceLink(url);
  if (!href) return <span>{label}</span>;
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer">
      {label || host}
    </Link>
  );
}

export function Image({ node, media }: A2uiRendererProps) {
  const variant = text(node.props["variant"]);
  return (
    <Media node={node} media={media} kind="image" label={describe(node)}>
      {(src) => (
        <img
          className="culmen-a2ui-surface__image"
          src={src}
          alt={describe(node)}
          data-fit={option(node.props["fit"]) ?? "fill"}
          data-variant={imageVariants.has(variant) ? variant : "mediumFeature"}
        />
      )}
    </Media>
  );
}

export function Video({ node, media }: A2uiRendererProps) {
  return (
    <Media node={node} media={media} kind="video" label={accessibleName(node) ?? ""}>
      {(src) => (
        <video
          className="culmen-a2ui-surface__video"
          src={src}
          poster={media(node.props["posterUrl"], "image")}
          aria-label={accessibleName(node)}
          controls
        />
      )}
    </Media>
  );
}

export function AudioPlayer({ node, media }: A2uiRendererProps) {
  return (
    <Media node={node} media={media} kind="audio" label={describe(node)}>
      {(src) => (
        <audio
          className="culmen-a2ui-surface__audio"
          src={src}
          aria-label={text(node.props["description"]) || undefined}
          controls
        />
      )}
    </Media>
  );
}

export function Icon({ node }: A2uiRendererProps) {
  const name = a2uiIcon(node.props["name"]);
  const label = accessibleName(node);
  if (name && label) return <CulmenIcon icon={name} size="lg" label={label} />;
  if (name) return <CulmenIcon icon={name} size="lg" decorative />;
  return (
    <svg
      className="culmen-a2ui-surface__icon"
      viewBox="0 0 24 24"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" })}
      data-icon={option(node.props["name"])}
    >
      <path d={option(record(node.props["name"])["svgPath"])} />
    </svg>
  );
}
