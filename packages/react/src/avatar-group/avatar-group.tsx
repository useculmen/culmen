"use client";

import { avatarGroupMessages } from "@culmen/core";
import { Avatar } from "../avatar/index.ts";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type { AvatarGroupProps } from "./types.ts";

export function AvatarGroup({
  size = "md",
  people,
  max = 4,
  total = 0,
  className,
  ...rest
}: AvatarGroupProps) {
  const { locale, t } = useMessages(avatarGroupMessages);
  const shown = people.slice(0, max);
  const more = Math.max(total, people.length) - shown.length;
  return (
    <ul
      {...rest}
      className={classes("culmen-avatar-group", className)}
      role="list"
      data-size={size}
    >
      {shown.map(({ name, src }, index) => (
        <li key={index} className="culmen-avatar-group__item">
          <Avatar name={name} src={src} size={size} />
        </li>
      ))}
      {more > 0 && (
        <li className="culmen-avatar-group__item">
          <Avatar.Root
            className="culmen-avatar-group__more"
            size={size}
            role="img"
            aria-label={t("avatarGroup.more", { count: more })}
          >
            <Avatar.Fallback>
              {`+${new Intl.NumberFormat(locale, { notation: "compact" }).format(more)}`}
            </Avatar.Fallback>
          </Avatar.Root>
        </li>
      )}
    </ul>
  );
}
