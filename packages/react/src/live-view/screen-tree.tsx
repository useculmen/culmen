"use client";

import { screenText, type ScreenInput, type ScreenNode } from "@culmen/core";
import {
  createScreenCheck,
  createScreenField,
  createScreenFocus,
  isScreenRole,
  isScreenText,
  screenControl,
  screenFlag,
  screenPlace,
  showScreen,
} from "@culmen/core/engines/screen-tree";
import { memo, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ignoreHeldEnter } from "../menu/held-enter.ts";

const nodeClass = "culmen-live-view__node";

const nobody: ReadonlySet<string> = new Set();

interface ScreenTreeProps {
  tree: readonly ScreenNode[];
  focused: string | undefined;
  held: boolean;
  onInput: (input: ScreenInput) => void;
  onRelease: () => void;
}

interface SharedProps {
  group: string;
  held: boolean;
  onInput: (input: ScreenInput) => void;
}

interface NodeProps extends SharedProps {
  node: ScreenNode;
  inert: boolean;
}

interface NodesProps extends SharedProps {
  nodes: readonly ScreenNode[];
  behind: ReadonlySet<string>;
}

const nodeProps = ({ node, inert }: Pick<NodeProps, "node" | "inert">) => ({
  "data-screen-id": node.id,
  "aria-description": node.description,
  inert,
  style: screenPlace(node.box) as CSSProperties | undefined,
});

const Field = memo(function Field({ node, held, inert, onInput }: NodeProps) {
  const field = useRef<HTMLInputElement & HTMLTextAreaElement & HTMLSelectElement>(null);
  const [control] = useState(createScreenField);
  useLayoutEffect(() => control.show(field.current!, node), [control, node]);
  useLayoutEffect(() => control.stop, [control]);
  const { value = "", options } = node;
  const isCombobox = isScreenRole(["combobox"], node);
  const shared = {
    ...nodeProps({ node, inert }),
    ref: field,
    className: nodeClass,
    "aria-label": node.name,
    "aria-invalid": screenFlag(node.invalid),
    required: node.required,
    disabled: node.disabled,
    tabIndex: held ? undefined : -1,
    onInput: () => {
      control.edited();
      onInput({ type: "change", id: node.id, value: field.current!.value });
    },
  };
  if (node.multiline) return <textarea {...shared} readOnly={!held} />;
  if (options)
    return (
      <select {...shared} disabled={node.disabled || !held}>
        {!options.includes(value) && <option value={value}>{value}</option>}
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  return (
    <input
      {...shared}
      type={node.secret ? "password" : isScreenRole(["searchbox"], node) ? "search" : "text"}
      role={isCombobox ? "combobox" : undefined}
      aria-expanded={isCombobox ? (node.expanded ?? false) : undefined}
      autoComplete="off"
      readOnly={!held}
    />
  );
});

const Check = memo(function Check({ node, group, held, inert, onInput }: NodeProps) {
  const box = useRef<HTMLInputElement>(null);
  const [control] = useState(createScreenCheck);
  const { checked = false } = node;
  useLayoutEffect(() => control.show(box.current!, checked), [control, checked]);
  useLayoutEffect(() => control.stop, [control]);
  const isRadio = node.role === "radio";
  return (
    <input
      {...nodeProps({ node, inert })}
      ref={box}
      className={nodeClass}
      type={isRadio ? "radio" : "checkbox"}
      role={node.role === "switch" ? "switch" : undefined}
      name={isRadio ? group : undefined}
      aria-label={node.name}
      aria-invalid={screenFlag(node.invalid)}
      required={node.required}
      disabled={node.disabled || !held}
      onChange={(event) => {
        control.edited();
        onInput({ type: "check", id: node.id, checked: event.currentTarget.checked });
      }}
    />
  );
});

const Press = memo(function Press({ node, held, inert, onInput }: NodeProps) {
  return (
    <button
      {...nodeProps({ node, inert })}
      className={nodeClass}
      type="button"
      role={node.role === "link" ? "link" : undefined}
      aria-expanded={node.expanded}
      aria-disabled={node.disabled || !held ? "true" : undefined}
      tabIndex={held ? undefined : -1}
      onKeyDown={ignoreHeldEnter}
      onClick={() => {
        if (held && !node.disabled) onInput({ type: "press", id: node.id });
      }}
    >
      {screenText(node)}
    </button>
  );
});

const Plain = memo(function Plain({
  node,
  inert,
  behind,
  group,
  ...shared
}: NodeProps & Pick<NodesProps, "behind">) {
  const { role, name, level = 2, children = [] } = node;
  const isText = isScreenText(node);
  return (
    <div
      {...nodeProps({ node, inert })}
      className={isText || role === "img" ? nodeClass : undefined}
      role={role === "text" ? undefined : role === "alert" ? "status" : role}
      aria-live={isScreenRole(["alert", "status"], node) ? "off" : undefined}
      aria-level={role === "heading" ? level : undefined}
      aria-label={isText ? undefined : name}
      tabIndex={isScreenRole(["dialog", "alertdialog"], node) ? -1 : undefined}
    >
      {isText ? (
        name
      ) : (
        <Nodes {...shared} nodes={children} behind={behind} group={`${group}-${node.id}`} />
      )}
    </div>
  );
});

const controls = { field: Field, check: Check, press: Press };

function Nodes({ nodes, behind, ...shared }: NodesProps) {
  return nodes.map((node) => {
    const own = { ...shared, node, inert: behind.has(node.id) };
    const key = `${node.role} ${node.id}`;
    const kind = screenControl(node);
    if (kind === "plain")
      return <Plain key={key} {...own} behind={node.children?.length ? behind : nobody} />;
    const Control = controls[kind];
    return <Control key={key} {...own} />;
  });
}

export function ScreenTree({ tree, focused, held, onInput, onRelease }: ScreenTreeProps) {
  const layer = useRef<HTMLDivElement>(null);
  const group = useId();
  const [shown, setShown] = useState(() => showScreen(undefined, tree));
  if (shown.given !== tree) setShown(showScreen(shown, tree));
  const [focus] = useState(createScreenFocus);
  useLayoutEffect(() => {
    focus.show({ layer: layer.current!, focused, held, onInput, onRelease });
  });
  useLayoutEffect(() => focus.stop, [focus]);
  return (
    <div
      ref={layer}
      className="culmen-live-view__tree"
      tabIndex={-1}
      onFocus={(event) => focus.enter(event.target)}
      onBlur={(event) => focus.leave(event.relatedTarget)}
      onKeyDown={(event) => focus.press(event.nativeEvent)}
    >
      <Nodes nodes={shown.tree} behind={shown.behind} group={group} held={held} onInput={onInput} />
    </div>
  );
}
