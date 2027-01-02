import { createMemo, createUniqueId, For, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  permissionDecisions,
  permissionIcons,
  permissionRulesMessages,
  type ChangeDetails,
  type PermissionDecision,
  type PermissionRule,
} from "@culmen/core";
import { closeIcon } from "@culmen/icons";
import { changeFrom } from "../change.ts";
import { Icon } from "../icon/icon.tsx";
import { ignoreHeldEnter } from "../held-enter.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { createListFocus } from "../list-focus.ts";
import { useMessages } from "../locale/locale.tsx";

export interface PermissionRulesProps extends Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "title" | "children"
> {
  items: readonly PermissionRule[];
  title?: string;
  onDecisionChange?: (
    id: string,
    decision: PermissionDecision,
    details: ChangeDetails<"item-press">,
  ) => void;
  onRemove?: (id: string, details: ChangeDetails<"remove-press">) => void;
}

export function PermissionRules(props: PermissionRulesProps) {
  const { t } = useMessages(permissionRulesMessages);
  const rest = omit(props, "items", "title", "onDecisionChange", "onRemove", "class");
  const titleId = createUniqueId();
  let title!: HTMLParagraphElement;
  let list: HTMLUListElement | undefined;

  const keepFocusAfter = createListFocus(() => props.items.map(({ id }) => id), {
    list: () => (list?.isConnected ? list : undefined),
    control: "button, select",
    fallback: () => title,
  });

  return (
    <section {...rest} class={["culmen-permission-rules", props.class]} aria-labelledby={titleId}>
      <p class="culmen-permission-rules__title" id={titleId} tabindex="-1" ref={title}>
        {props.title ?? t("permissionRules.label")}
      </p>
      <Show
        when={props.items.length > 0}
        fallback={<p class="culmen-permission-rules__empty">{t("permissionRules.empty")}</p>}
      >
        <ul class="culmen-permission-rules__list" role="list" ref={list}>
          <For each={props.items} keyed={(item) => item.id}>
            {(item) => {
              const descriptionId = createUniqueId();
              const decision = createMemo(() => item().decision);
              const description = () =>
                [
                  item().description,
                  item().setBy && t("permissionRules.setBy", { name: item().setBy! }),
                ]
                  .filter(Boolean)
                  .join(" · ");
              const isFixed = () => !!item().setBy || !props.onDecisionChange;
              return (
                <li class="culmen-permission-rules__item" data-decision={decision()}>
                  <Icon
                    class="culmen-permission-rules__icon"
                    icon={permissionIcons[decision()]}
                    size="sm"
                    decorative
                  />
                  <span class="culmen-permission-rules__rule">{item().title}</span>
                  <Show when={description()}>
                    <span class="culmen-permission-rules__description" id={descriptionId}>
                      {description()}
                    </span>
                  </Show>
                  <Show
                    when={!isFixed()}
                    fallback={
                      <span class="culmen-permission-rules__fixed">
                        {t(`permissionRules.${decision()}`)}
                      </span>
                    }
                  >
                    <div
                      class="culmen-native-select culmen-permission-rules__decision"
                      data-size="sm"
                      data-choices={permissionDecisions
                        .map((choice) => t(`permissionRules.${choice}`))
                        .join("\n")}
                    >
                      <select
                        class="culmen-native-select__input"
                        aria-label={item().title}
                        aria-describedby={description() ? descriptionId : undefined}
                        value={decision()}
                        onChange={(event) => {
                          const next = event.currentTarget.value as PermissionDecision;
                          const { id } = item();
                          event.currentTarget.value = decision();
                          props.onDecisionChange?.(id, next, changeFrom("item-press", event));
                        }}
                      >
                        <For each={permissionDecisions}>
                          {(choice) => (
                            <option value={choice}>{t(`permissionRules.${choice}`)}</option>
                          )}
                        </For>
                      </select>
                    </div>
                  </Show>
                  <Show when={props.onRemove && !item().setBy}>
                    <IconButton
                      class="culmen-permission-rules__remove"
                      aria-describedby={description() ? descriptionId : undefined}
                      onKeyDown={ignoreHeldEnter}
                      icon={closeIcon}
                      size="sm"
                      aria-label={t("permissionRules.remove", { title: item().title })}
                      onClick={(event) => {
                        if (event.detail > 1) return;
                        const { id } = item();
                        const details = changeFrom("remove-press", event);
                        keepFocusAfter(id, details);
                        props.onRemove?.(id, details);
                      }}
                    />
                  </Show>
                </li>
              );
            }}
          </For>
        </ul>
      </Show>
    </section>
  );
}
