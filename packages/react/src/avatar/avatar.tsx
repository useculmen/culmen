"use client";

import { avatarMessages, initials } from "@culmen/core";
import {
  Avatar as AvatarRoot,
  AvatarFallback as AvatarFallbackPart,
  AvatarImage as AvatarImagePart,
} from "@ui-sdk/react/avatar";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type {
  AvatarFallbackProps,
  AvatarImageProps,
  AvatarProps,
  AvatarRootProps,
} from "./types.ts";

export function Root({ size = "md", className, ...rest }: AvatarRootProps) {
  return <AvatarRoot {...rest} className={classes("culmen-avatar", className)} data-size={size} />;
}

export function Image({ className, ...rest }: AvatarImageProps) {
  return <AvatarImagePart {...rest} className={classes("culmen-avatar__image", className)} />;
}

export function Fallback({ className, ...rest }: AvatarFallbackProps) {
  return <AvatarFallbackPart {...rest} className={classes("culmen-avatar__fallback", className)} />;
}

export function WholeAvatar({ name, src, presence, ...rest }: AvatarProps) {
  const { t } = useMessages(avatarMessages);
  const label = presence ? t(`avatar.${presence}`, { name }) : name;
  return (
    <Root {...rest} role="img" aria-label={label} data-presence={presence}>
      {src && <Image src={src} alt="" />}
      <Fallback>{initials(name)}</Fallback>
      {presence && <span className="culmen-avatar__presence" />}
    </Root>
  );
}
