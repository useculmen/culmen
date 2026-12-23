import { For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { avatarGroupMessages, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/avatar-group";
import { Avatar } from "../avatar/avatar.tsx";
import { useMessages } from "../locale/locale.tsx";

type AvatarGroupSpecProps = SpecProps<typeof spec>;

export interface AvatarGroupPerson {
  name: string;
  src?: string;
}

export interface AvatarGroupProps
  extends
    AvatarGroupSpecProps,
    Omit<JSX.HTMLAttributes<HTMLUListElement>, keyof AvatarGroupSpecProps | "children"> {
  "aria-label": string;
  people: readonly AvatarGroupPerson[];
  max?: number;
  total?: number;
}

export function AvatarGroup(props: AvatarGroupProps) {
  const { locale, t } = useMessages(avatarGroupMessages);
  const merged = merge({ size: "md", max: 4 } as const, props);
  const rest = omit(merged, "size", "people", "max", "total", "class");
  const shown = () => merged.people.slice(0, merged.max);
  const more = () => Math.max(merged.total ?? 0, merged.people.length) - shown().length;
  return (
    <ul {...rest} class={["culmen-avatar-group", merged.class]} role="list" data-size={merged.size}>
      <For each={shown()} keyed={false}>
        {(person) => (
          <li class="culmen-avatar-group__item">
            <Avatar name={person().name} src={person().src} size={merged.size} />
          </li>
        )}
      </For>
      <Show when={more() > 0}>
        <li class="culmen-avatar-group__item">
          <Avatar.Root
            class="culmen-avatar-group__more"
            size={merged.size}
            role="img"
            aria-label={t("avatarGroup.more", { count: more() })}
          >
            <Avatar.Fallback>
              +{new Intl.NumberFormat(locale(), { notation: "compact" }).format(more())}
            </Avatar.Fallback>
          </Avatar.Root>
        </li>
      </Show>
    </ul>
  );
}
