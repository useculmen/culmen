import { createMemo, createSignal, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  scopeSwitcherMessages,
  type ChangeDetails,
  type Scope,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/scope-switcher";
import { callHandler } from "../change.ts";
import { createLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { ScopeLabel } from "./scope-label.tsx";

type ScopeSwitcherSpecProps = SpecProps<typeof spec>;

export type ScopeSwitcherSize = NonNullable<ScopeSwitcherSpecProps["size"]>;

export interface ScopeSwitcherProps
  extends
    ScopeSwitcherSpecProps,
    Omit<
      JSX.ButtonHTMLAttributes<HTMLButtonElement>,
      keyof ScopeSwitcherSpecProps | "children" | "type" | "value" | "name" | "ref" | "aria-label"
    > {
  label: string;
  scopes: readonly Scope[];
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string, details: ChangeDetails) => void) | undefined;
  createLabel?: string | undefined;
  onCreate?: (() => void) | undefined;
}

export function ScopeSwitcher(props: ScopeSwitcherProps) {
  const { t } = useMessages(scopeSwitcherMessages);
  const merged = merge({ size: "md", compact: false, disabled: false } as const, props);
  const rest = omit(
    merged,
    "size",
    "compact",
    "class",
    "label",
    "scopes",
    "value",
    "defaultValue",
    "onValueChange",
    "createLabel",
    "onCreate",
  );
  const [own, setOwn] = createSignal<string>();
  const list = createLazyMenu(() => import("./scope-list.tsx"));
  let button!: HTMLButtonElement;
  const value = () => (props.value === undefined ? (own() ?? props.defaultValue) : props.value);
  const current = createMemo(() => props.scopes.find((scope) => scope.value === value()));
  const pick = (next: string, details: ChangeDetails) => {
    props.onValueChange?.(next, details);
    if (!details.canceled) setOwn(next);
  };
  return (
    <>
      <button
        {...rest}
        ref={button}
        class={["culmen-scope-switcher", merged.class]}
        type="button"
        disabled={merged.disabled}
        data-size={merged.size}
        data-compact={merged.compact ? "" : undefined}
        aria-haspopup="listbox"
        aria-expanded={list.trigger["aria-expanded"]}
        onPointerEnter={(event) => {
          callHandler(props.onPointerEnter, event);
          list.trigger.onPointerEnter();
        }}
        onFocusIn={(event) => {
          callHandler(props.onFocusIn, event);
          list.trigger.onFocusIn();
        }}
        onFocusOut={(event) => {
          callHandler(props.onFocusOut, event);
          list.trigger.onFocusOut();
        }}
        onClick={(event) => {
          callHandler(props.onClick, event);
          list.trigger.onClick(event);
        }}
        onKeyDown={(event) => {
          callHandler(props.onKeyDown, event);
          list.trigger.onKeyDown(event);
        }}
      >
        <span class="culmen-scope-switcher__label">
          {t("scopeSwitcher.label", { label: props.label })}
        </span>
        <Show
          when={current()}
          fallback={
            <span class="culmen-scope-switcher__text">
              <span class="culmen-scope-switcher__name">{t("scopeSwitcher.choose")}</span>
            </span>
          }
        >
          {(scope) => <ScopeLabel scope={scope()} />}
        </Show>
      </button>
      <Show when={list.loaded()} keyed>
        {({ ScopeList }) => (
          <ScopeList
            anchor={button}
            label={props.label}
            scopes={props.scopes}
            current={current()?.value ?? null}
            createLabel={props.createLabel}
            open={list.open() !== null}
            onClose={list.close}
            onPick={pick}
            onCreate={props.onCreate}
          />
        )}
      </Show>
    </>
  );
}
