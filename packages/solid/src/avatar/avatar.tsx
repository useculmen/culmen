import type { ComponentProps } from "solid-js";
import { merge, omit, Show } from "solid-js";
import {
  Avatar as UiAvatar,
  AvatarFallback as UiAvatarFallback,
  AvatarImage as UiAvatarImage,
} from "@ui-sdk/solid/avatar";
import { avatarMessages, type DataValues, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/avatar";
import { useMessages } from "../locale/locale.tsx";

type AvatarSpecProps = SpecProps<typeof spec>;

type Classed<P> = Omit<P, "class"> & { class?: string };

export type AvatarSize = NonNullable<AvatarSpecProps["size"]>;

export type AvatarPresence = NonNullable<DataValues<(typeof spec)["data"]>["presence"]>;

export type AvatarRootProps = Classed<
  Omit<ComponentProps<typeof UiAvatar>, keyof AvatarSpecProps>
> &
  AvatarSpecProps;
export type AvatarImageProps = Classed<ComponentProps<typeof UiAvatarImage>>;
export type AvatarFallbackProps = Classed<ComponentProps<typeof UiAvatarFallback>>;

function Root(props: AvatarRootProps) {
  const merged = merge({ size: "md" } as const, props);
  const rest = omit(merged, "size", "class");
  return <UiAvatar {...rest} class={["culmen-avatar", merged.class]} data-size={merged.size} />;
}

function Image(props: AvatarImageProps) {
  const rest = omit(props, "class");
  return <UiAvatarImage {...rest} class={["culmen-avatar__image", props.class]} />;
}

function Fallback(props: AvatarFallbackProps) {
  const rest = omit(props, "class");
  return <UiAvatarFallback {...rest} class={["culmen-avatar__fallback", props.class]} />;
}

export interface AvatarProps extends Omit<AvatarRootProps, "children"> {
  name: string;
  src?: string | undefined;
  presence?: AvatarPresence;
}

const initials = (name: string) => {
  const words = name.split(/\s+/).filter(Boolean);
  return [words[0], words.length > 1 ? words.at(-1) : undefined]
    .map((word) => [...(word ?? "")][0] ?? "")
    .join("")
    .toUpperCase();
};

function WholeAvatar(props: AvatarProps) {
  const { t } = useMessages(avatarMessages);
  const rest = omit(props, "name", "src", "presence");
  const label = () =>
    props.presence ? t(`avatar.${props.presence}`, { name: props.name }) : props.name;
  return (
    <Root {...rest} role="img" aria-label={label()} data-presence={props.presence}>
      <Show when={props.src}>{(src) => <Image src={src()} alt="" />}</Show>
      <Fallback>{initials(props.name)}</Fallback>
      <Show when={props.presence}>
        <span class="culmen-avatar__presence" />
      </Show>
    </Root>
  );
}

export const Avatar = Object.assign(WholeAvatar, { Root, Image, Fallback });
