import type { ComponentProps } from "solid-js";
import { merge, omit } from "solid-js";
import {
  Avatar as UiAvatar,
  AvatarFallback as UiAvatarFallback,
  AvatarImage as UiAvatarImage,
} from "@ui-sdk/solid/avatar";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/avatar";

type AvatarSpecProps = SpecProps<typeof spec>;

type Classed<P> = Omit<P, "class"> & { class?: string };

export type AvatarSize = NonNullable<AvatarSpecProps["size"]>;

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

export const Avatar = { Root, Image, Fallback };
