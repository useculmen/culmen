import {
  createEffect,
  createMemo,
  createUniqueId,
  For,
  Match,
  onCleanup,
  Show,
  Switch,
} from "solid-js";
import { keepEqual, type ScreenInput, type ScreenNode, screenText } from "@culmen/core";
import {
  createScreenCheck,
  createScreenField,
  createScreenFocus,
  isScreenRole,
  isScreenText,
  keepBehind,
  screenControl,
  screenFlag,
  screenPlace,
} from "@culmen/core/engines/screen-tree";
import { ignoreHeldEnter } from "../held-enter.ts";

const nodeClass = "culmen-live-view__node";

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

function Field(props: NodeProps) {
  let field!: HTMLInputElement & HTMLTextAreaElement & HTMLSelectElement;
  const value = () => props.node.value ?? "";
  const { show, edited, stop } = createScreenField();
  onCleanup(stop);
  createEffect(
    () => ({ value: props.node.value, secret: props.node.secret }),
    (node) => show(field, node),
  );
  const shared = () => ({
    class: nodeClass,
    "data-screen-id": props.node.id,
    inert: props.behind.has(props.node.id),
    "aria-label": props.node.name,
    "aria-description": props.node.description,
    "aria-invalid": screenFlag(props.node.invalid),
    required: props.node.required,
    disabled: props.node.disabled,
    tabindex: props.held ? undefined : -1,
    style: screenPlace(props.node.box),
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
            props.node.secret
              ? "password"
              : isScreenRole(["searchbox"], props.node)
                ? "search"
                : "text"
          }
          role={isScreenRole(["combobox"], props.node) ? "combobox" : undefined}
          aria-expanded={
            isScreenRole(["combobox"], props.node)
              ? screenFlag(props.node.expanded ?? false)
              : undefined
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
  const { show, edited, stop } = createScreenCheck();
  onCleanup(stop);
  createEffect(
    () => props.node.checked ?? false,
    (checked) => show(box, checked),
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
      aria-invalid={screenFlag(props.node.invalid)}
      required={props.node.required}
      disabled={props.node.disabled || !props.held}
      style={screenPlace(props.node.box)}
      onChange={() => {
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
      aria-expanded={screenFlag(props.node.expanded)}
      aria-disabled={props.node.disabled || !props.held ? "true" : undefined}
      tabindex={props.held ? undefined : -1}
      style={screenPlace(props.node.box)}
      onKeyDown={ignoreHeldEnter}
      onClick={() => {
        if (props.held && !props.node.disabled) props.onInput({ type: "press", id: props.node.id });
      }}
    >
      {screenText(props.node)}
    </button>
  );
}

function Plain(props: NodeProps) {
  const isText = () => isScreenText(props.node);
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
      aria-live={isScreenRole(["alert", "status"], props.node) ? "off" : undefined}
      aria-level={props.node.role === "heading" ? (props.node.level ?? 2) : undefined}
      aria-label={isText() ? undefined : props.node.name}
      aria-description={props.node.description}
      tabindex={isScreenRole(["dialog", "alertdialog"], props.node) ? -1 : undefined}
      style={screenPlace(props.node.box)}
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
            <Match when={screenControl(node()) === "press"}>
              <Press {...own} />
            </Match>
            <Match when={screenControl(node()) === "field"}>
              <Field {...own} />
            </Match>
            <Match when={screenControl(node()) === "check"}>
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
  const group = createUniqueId();
  const tree = createMemo<readonly ScreenNode[]>((last) => keepEqual(last, props.tree));
  const behind = createMemo<ReadonlySet<string>>((last) => keepBehind(last, tree()));
  const { show, enter, leave, press, stop } = createScreenFocus();
  onCleanup(stop);
  createEffect(
    () => [props.focused, props.held, tree()] as const,
    ([focused, held]) =>
      show({
        layer,
        focused,
        held,
        onInput: (input) => props.onInput(input),
        onRelease: () => props.onRelease(),
      }),
  );
  return (
    <div
      ref={layer}
      class="culmen-live-view__tree"
      tabindex={-1}
      onFocusOut={(event) => leave(event.relatedTarget)}
      onFocusIn={(event) => enter(event.target as HTMLElement)}
      onKeyDown={press}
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
