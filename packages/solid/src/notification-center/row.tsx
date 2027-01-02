import { createMemo, For, Show } from "solid-js";
import { safeUrl } from "@culmen/core";
import {
  mostActions,
  refusalText,
  type ItemState,
  type NotificationItem,
  type NotificationTranslate,
} from "@culmen/core/engines/notifications";
import { checkIcon, circleDotIcon } from "@culmen/icons";
import { Avatar } from "../avatar/avatar.tsx";
import { Button } from "../button/button.tsx";
import { ignoreHeldEnter } from "../held-enter.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

export interface RowProps {
  item: NotificationItem;
  state: ItemState;
  clock: string | undefined;
  dateTime: string | undefined;
  t: NotificationTranslate;
  canMark: boolean;
  canAct: boolean;
  onOpen: (id: string, event: MouseEvent) => void;
  onMark: (id: string, isUnread: boolean, event: MouseEvent) => void;
  onAct: (id: string, action: string, event: MouseEvent) => void;
}

export function Row(props: RowProps) {
  const href = createMemo(() => safeUrl(props.item.href));
  const actions = () => (props.canAct ? (props.item.actions ?? []).slice(0, mostActions) : []);
  const mark = () =>
    props.t(props.state.isUnread ? "notificationCenter.read" : "notificationCenter.keepUnread");
  const about = (action: string) =>
    props.t("notificationCenter.about", { action, title: props.item.title });
  const Title = () => (
    <>
      <span class="culmen-notification-center__title">{props.item.title}</span>
      <Show when={props.state.isUnread}>
        <VisuallyHidden>, {props.t("notificationCenter.unread")}</VisuallyHidden>
      </Show>
    </>
  );
  return (
    <li
      class="culmen-notification-center__item"
      data-unread={props.state.isUnread ? "" : undefined}
      aria-busy={props.state.isBusy ? "true" : undefined}
    >
      <Show when={props.state.isUnread}>
        <span class="culmen-notification-center__dot" aria-hidden="true" />
      </Show>
      <Show when={props.item.by?.name}>
        {(name) => (
          <Avatar
            class="culmen-notification-center__avatar"
            name={name()}
            src={props.item.by?.src}
            size="sm"
            aria-hidden="true"
          />
        )}
      </Show>
      <div class="culmen-notification-center__content">
        <Show
          when={href()}
          fallback={
            <span class="culmen-notification-center__text">
              <Title />
            </span>
          }
        >
          <a
            class="culmen-notification-center__link"
            href={href()}
            onClick={(event) => props.onOpen(props.item.id, event)}
            onAuxClick={(event) => {
              if (event.button === 1) props.onOpen(props.item.id, event);
            }}
          >
            <Title />
          </a>
        </Show>
        <Show when={props.item.description}>
          <span class="culmen-notification-center__description">{props.item.description}</span>
        </Show>
        <Show when={props.clock}>
          <time class="culmen-notification-center__time" datetime={props.dateTime}>
            {props.clock}
          </time>
        </Show>
        <Show when={props.state.refusal}>
          {(refusal) => (
            <p class="culmen-notification-center__problem">{refusalText(refusal(), props.t)}</p>
          )}
        </Show>
        <Show when={actions().length > 0}>
          <div class="culmen-notification-center__actions">
            <For each={actions()} keyed={({ id }) => id}>
              {(action) => (
                <Button
                  class="culmen-notification-center__action"
                  variant="outline"
                  size="sm"
                  aria-label={about(action().label)}
                  loading={props.state.running === action().id}
                  aria-disabled={
                    props.state.running && props.state.running !== action().id ? "true" : undefined
                  }
                  onKeyDown={ignoreHeldEnter}
                  onClick={(event) => props.onAct(props.item.id, action().id, event)}
                >
                  {action().label}
                </Button>
              )}
            </For>
          </div>
        </Show>
      </div>
      <Show when={props.canMark}>
        <IconButton
          class="culmen-notification-center__read"
          icon={props.state.isUnread ? checkIcon : circleDotIcon}
          size="sm"
          tooltip={mark()}
          aria-label={about(mark())}
          onKeyDown={ignoreHeldEnter}
          onClick={(event) => props.onMark(props.item.id, !props.state.isUnread, event)}
        />
      </Show>
    </li>
  );
}
