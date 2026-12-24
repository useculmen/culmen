import {
  createEffect,
  createMemo,
  createUniqueId,
  For,
  Match,
  onCleanup,
  Show,
  Switch,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  behindDialog,
  keepEqual,
  type ScreenBox,
  type ScreenInput,
  type ScreenNode,
  screenText,
} from "@culmen/core";
import { ignoreHeldEnter } from "../held-enter.ts";

const settleTime = 1000;

const nodeClass = "culmen-live-view__node";

const place = (box: ScreenBox | undefined): JSX.CSSProperties | undefined =>
  box && {
    "--culmen-live-view-node-x": `${box.x}`,
    "--culmen-live-view-node-y": `${box.y}`,
    "--culmen-live-view-node-width": `${box.width}`,
    "--culmen-live-view-node-height": `${box.height}`,
  };

const flag = (value: boolean | undefined) =>
  value === undefined ? undefined : (`${value}` as const);

const createSettling = (apply: () => void) => {
  let editedAt = Number.NEGATIVE_INFINITY;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const settle = () => {
    clearTimeout(timer);
    const left = editedAt + settleTime - performance.now();
    if (left <= 0) apply();
    else timer = setTimeout(settle, left);
  };
  onCleanup(() => clearTimeout(timer));
  return {
    settle,
    edited: () => {
      editedAt = performance.now();
      settle();
    },
  };
};

const canHoldFocus = (element: Element) =>
  element.isConnected && !element.matches(":disabled") && !element.closest("[inert]");

const idOf = (target: EventTarget | null) =>
  (target as Element | null)?.closest<HTMLElement>("[data-screen-id]")?.dataset["screenId"];

interface ScreenTreeProps {
  tree: readonly ScreenNode[];
  focused: string | undefined;
  held: boolean;
  onInput: (input: ScreenInput) => void;
  onRelease: () => void;
}

interface NodeProps {
  node: ScreenNode;
  group: string;
  held: boolean;
  behind: ReadonlySet<string>;
  onInput: (input: ScreenInput) => void;
}

const isIn = (roles: readonly string[], node: ScreenNode) => roles.includes(node.role);

function Field(props: NodeProps) {
  let field!: HTMLInputElement & HTMLTextAreaElement & HTMLSelectElement;
  const value = () => props.node.value ?? "";
  const { edited, settle } = createSettling(() => {
    const next = untrack(value);
    const isUnknown = untrack(() => props.node.secret && props.node.value === undefined);
    if (!isUnknown && field.value !== next) field.value = next;
  });
  createEffect(() => props.node.value, settle);
  const shared = () => ({
    class: nodeClass,
    "data-screen-id": props.node.id,
    inert: props.behind.has(props.node.id),
    "aria-label": props.node.name,
    "aria-description": props.node.description,
    "aria-invalid": flag(props.node.invalid),
    required: props.node.required,
    disabled: props.node.disabled,
    tabindex: props.held ? undefined : -1,
    style: place(props.node.box),
    onInput: () => {
      edited();
      props.onInput({ type: "change", id: props.node.id, value: field.value });
    },
  });
  return (
    <Switch
      fallback={
        <input
          {...shared()}
          ref={field}
          type={
            props.node.secret ? "password" : isIn(["searchbox"], props.node) ? "search" : "text"
          }
          role={isIn(["combobox"], props.node) ? "combobox" : undefined}
          aria-expanded={
            isIn(["combobox"], props.node) ? flag(props.node.expanded ?? false) : undefined
          }
          autocomplete="off"
          readonly={!props.held}
        />
      }
    >
      <Match when={props.node.multiline}>
        <textarea {...shared()} ref={field} readonly={!props.held} />
      </Match>
      <Match when={props.node.options}>
        {(options) => (
          <select {...shared()} ref={field} disabled={props.node.disabled || !props.held}>
            <Show when={!options().includes(value())}>
              <option value={value()}>{value()}</option>
            </Show>
            <For each={options()}>{(option) => <option value={option}>{option}</option>}</For>
          </select>
        )}
      </Match>
    </Switch>
  );
}

function Check(props: NodeProps) {
  let box!: HTMLInputElement;
  let isChosen = false;
  const { edited, settle } = createSettling(() => {
    const isLeft = isChosen && box.type === "radio";
    isChosen = false;
    if (!isLeft) box.checked = box.defaultChecked;
    else if (box.checked)
      for (const radio of document.getElementsByName(box.name) as NodeListOf<HTMLInputElement>)
        radio.checked = radio.defaultChecked;
  });
  createEffect(
    () => props.node.checked ?? false,
    (checked) => {
      box.defaultChecked = checked;
      settle();
    },
  );
  return (
    <input
      ref={box}
      class={nodeClass}
      data-screen-id={props.node.id}
      inert={props.behind.has(props.node.id)}
      type={props.node.role === "radio" ? "radio" : "checkbox"}
      role={props.node.role === "switch" ? "switch" : undefined}
      name={props.node.role === "radio" ? props.group : undefined}
      aria-label={props.node.name}
      aria-description={props.node.description}
      aria-invalid={flag(props.node.invalid)}
      required={props.node.required}
      disabled={props.node.disabled || !props.held}
      style={place(props.node.box)}
      onChange={() => {
        isChosen = true;
        edited();
        props.onInput({ type: "check", id: props.node.id, checked: box.checked });
      }}
    />
  );
}

function Press(props: NodeProps) {
  return (
    <button
      class={nodeClass}
      data-screen-id={props.node.id}
      inert={props.behind.has(props.node.id)}
      type="button"
      role={props.node.role === "link" ? "link" : undefined}
      aria-description={props.node.description}
      aria-expanded={flag(props.node.expanded)}
      aria-disabled={props.node.disabled || !props.held ? "true" : undefined}
      tabindex={props.held ? undefined : -1}
      style={place(props.node.box)}
      onKeyDown={ignoreHeldEnter}
      onClick={() => {
        if (props.held && !props.node.disabled) props.onInput({ type: "press", id: props.node.id });
      }}
    >
      {screenText(props.node)}
    </button>
  );
}

const named = [
  "heading",
  "text",
  "cell",
  "columnheader",
  "rowheader",
  "listitem",
  "alert",
  "status",
];

function Plain(props: NodeProps) {
  const isText = () => isIn(named, props.node) && !props.node.children?.length;
  return (
    <div
      class={isText() || props.node.role === "img" ? nodeClass : undefined}
      data-screen-id={props.node.id}
      inert={props.behind.has(props.node.id)}
      role={
        props.node.role === "text"
          ? undefined
          : props.node.role === "alert"
            ? "status"
            : props.node.role
      }
      aria-live={isIn(["alert", "status"], props.node) ? "off" : undefined}
      aria-level={props.node.role === "heading" ? (props.node.level ?? 2) : undefined}
      aria-label={isText() ? undefined : props.node.name}
      aria-description={props.node.description}
      tabindex={isIn(["dialog", "alertdialog"], props.node) ? -1 : undefined}
      style={place(props.node.box)}
    >
      <Show
        when={isText()}
        fallback={
          <Nodes
            {...props}
            nodes={props.node.children ?? []}
            group={`${props.group}-${props.node.id}`}
          />
        }
      >
        {props.node.name}
      </Show>
    </div>
  );
}

function Nodes(props: Omit<NodeProps, "node"> & { nodes: readonly ScreenNode[] }) {
  return (
    <For each={props.nodes} keyed={(node) => `${node.role} ${node.id}`}>
      {(node) => {
        const own = {
          get node() {
            return node();
          },
          get group() {
            return props.group;
          },
          get held() {
            return props.held;
          },
          get behind() {
            return props.behind;
          },
          onInput: (input: ScreenInput) => props.onInput(input),
        };
        return (
          <Switch fallback={<Plain {...own} />}>
            <Match when={isIn(["button", "link"], node())}>
              <Press {...own} />
            </Match>
            <Match when={isIn(["textbox", "searchbox", "combobox"], node())}>
              <Field {...own} />
            </Match>
            <Match when={isIn(["checkbox", "switch", "radio"], node())}>
              <Check {...own} />
            </Match>
          </Switch>
        );
      }}
    </For>
  );
}

export function ScreenTree(props: ScreenTreeProps) {
  let layer!: HTMLDivElement;
  let current: HTMLElement | undefined;
  let known: string | undefined;
  let answer: string | undefined;
  let wanted: string | undefined;
  let isDoubted = false;
  let wasHeld = false;
  const sent = new Set<string>();
  const group = createUniqueId();
  const tree = createMemo<readonly ScreenNode[]>((last) => keepEqual(last, props.tree));
  const behind = createMemo(() => behindDialog(tree()));
  const elementOf = (id: string) =>
    layer.querySelector<HTMLElement>(`[data-screen-id="${CSS.escape(id)}"]`);
  const isLost = () => {
    const active = document.activeElement;
    return (
      current !== undefined &&
      !canHoldFocus(current) &&
      (active === null || active === document.body || active === current)
    );
  };
  const move = () => {
    const lost = isLost();
    if (!lost && !layer.contains(document.activeElement)) {
      wanted = undefined;
      return;
    }
    if (lost) wanted ??= known;
    if (wanted === undefined && !lost) return;
    const target = wanted === undefined ? null : elementOf(wanted);
    if (target && canHoldFocus(target)) {
      wanted = undefined;
      target.focus({ preventScroll: true });
    } else if (lost) layer.focus({ preventScroll: true });
  };
  const follow = (id: string) => {
    sent.clear();
    known = id;
    wanted = id;
  };
  const { edited, settle } = createSettling(() => {
    sent.clear();
    if (!isDoubted || answer === undefined) return;
    isDoubted = false;
    follow(answer);
    if (untrack(() => props.held)) move();
  });
  createEffect(
    () => [props.focused, props.held, tree()] as const,
    ([id, held]) => {
      if (id !== answer) {
        answer = id;
        isDoubted = id !== undefined && id !== known && sent.has(id);
        if (isDoubted) settle();
        else if (id === known) sent.clear();
        else if (id !== undefined) follow(id);
      }
      if (held) move();
      else if (wasHeld && (isLost() || layer.contains(document.activeElement)))
        untrack(() => props.onRelease());
      wasHeld = held;
    },
  );
  return (
    <div
      ref={layer}
      class="culmen-live-view__tree"
      tabindex={-1}
      onFocusOut={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && layer.contains(next)) return;
        const last = current;
        queueMicrotask(() => {
          if (last !== current || !last || document.activeElement === last) return;
          if (canHoldFocus(last)) current = undefined;
        });
      }}
      onFocusIn={(event) => {
        current = event.target as HTMLElement;
        const id = idOf(event.target);
        if (id === undefined || !props.held) return;
        wanted = undefined;
        if (id === known) return;
        known = id;
        isDoubted = false;
        sent.add(id);
        edited();
        props.onInput({ type: "focus", id });
      }}
      onKeyDown={(event) => {
        const id = idOf(event.target);
        if (!props.held || id === undefined || event.isComposing) return;
        const { key } = event;
        const isField = (event.target as Element).matches(
          "input:not([type=checkbox], [type=radio])",
        );
        if (key === "Escape" || (key === "Enter" && isField)) {
          event.preventDefault();
          if (!event.repeat) props.onInput({ type: "key", id, key });
        }
      }}
    >
      <Nodes
        nodes={tree()}
        group={group}
        held={props.held}
        behind={behind()}
        onInput={props.onInput}
      />
    </div>
  );
}
