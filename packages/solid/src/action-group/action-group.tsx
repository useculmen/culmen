import { For, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { actionGroupMessages } from "@culmen/core";
import type { IconSource } from "@culmen/icons";
import { useShortcutHint } from "@ui-sdk/solid/shortcuts";
import { Button } from "../button/button.tsx";
import { createHint } from "../icon-button/hint.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";

export interface ActionGroupAction {
  value: string;
  label: string;
  icon?: IconSource | undefined;
  primary?: boolean | undefined;
  labelHidden?: boolean | undefined;
  keys?: string | undefined;
  disabled?: boolean | undefined;
}

export interface ActionGroupProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  actions: readonly ActionGroupAction[];
  onAction?: (value: string) => void;
}

function ActionButton(props: { action: ActionGroupAction; onPress: (value: string) => void }) {
  const shortcut = useShortcutHint(() => props.action.keys ?? "");
  const hint = createHint(() =>
    props.action.keys && !props.action.labelHidden ? shortcut.text() : undefined,
  );
  const shared = {
    get "data-primary"() {
      return props.action.primary ? "" : undefined;
    },
    get "aria-disabled"() {
      return props.action.disabled ? ("true" as const) : undefined;
    },
    get "aria-keyshortcuts"() {
      return props.action.keys ? shortcut.ariaKeyshortcuts() : undefined;
    },
    onClick: () => {
      if (!props.action.disabled) props.onPress(props.action.value);
    },
  };
  return (
    <Show
      when={props.action.labelHidden && props.action.icon}
      fallback={
        <>
          <Button
            {...shared}
            {...(props.action.icon ? { startIcon: props.action.icon } : {})}
            ref={hint.ref}
            class="culmen-action-group__action"
            variant={props.action.primary ? "solid" : "outline"}
          >
            {props.action.label}
          </Button>
          {hint.view()}
        </>
      }
    >
      {(icon) => (
        <IconButton
          {...shared}
          class="culmen-action-group__action"
          variant={props.action.primary ? "solid" : "ghost"}
          icon={icon()}
          aria-label={props.action.label}
          tooltip={
            props.action.keys ? `${props.action.label} (${shortcut.text()})` : props.action.label
          }
        />
      )}
    </Show>
  );
}

export function ActionGroup(props: ActionGroupProps) {
  const { t } = useMessages(actionGroupMessages);
  const rest = omit(props, "actions", "onAction", "class");
  const folded = () => props.actions.filter(({ primary }) => !primary);
  const press = (value: string) => props.onAction?.(value);
  return (
    <div
      role="group"
      {...rest}
      class={["culmen-action-group", props.class]}
      data-collapsible={folded().length > 1 ? "" : undefined}
    >
      <For each={props.actions} keyed={(action) => action.value}>
        {(action) => <ActionButton action={action()} onPress={press} />}
      </For>
      <Show when={folded().length > 1}>
        <ActionMenu
          class="culmen-action-group__more"
          size="md"
          aria-label={t("actionGroup.more")}
          items={folded().map(({ value, label, icon, disabled, keys }) => ({
            id: value,
            label,
            icon,
            disabled,
            keys,
            onSelect: () => press(value),
          }))}
        />
      </Show>
    </div>
  );
}
