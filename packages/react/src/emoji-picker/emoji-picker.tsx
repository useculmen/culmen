"use client";

import { emojiPickerMessages, type SkinTone } from "@culmen/core";
import { emojiAddIcon } from "@culmen/icons";
import { useMemo, useRef, useState } from "react";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { mergeRefs } from "../refs.ts";
import { loadEmojiPanel } from "./load.ts";
import type { EmojiPickerProps } from "./types.ts";

export function EmojiPicker({
  size = "md",
  disabled = false,
  "aria-label": givenLabel,
  icon = emojiAddIcon,
  load,
  custom,
  recent,
  skinTone,
  defaultSkinTone = 0,
  onSkinToneChange,
  onSelect,
  className,
  ref,
  onPointerEnter,
  onFocus,
  onBlur,
  onClick,
  onKeyDown,
  ...rest
}: EmojiPickerProps) {
  const { t } = useMessages(emojiPickerMessages);
  const [ownSkinTone, setOwnSkinTone] = useState<SkinTone>(defaultSkinTone);
  const button = useRef<HTMLButtonElement>(null);
  const { open, loaded, close, trigger } = useLazyMenu(button, () => loadEmojiPanel(load));
  const attach = useMemo(() => mergeRefs(button, ref), [ref]);
  const label = givenLabel ?? t("emojiPicker.label");
  return (
    <>
      <IconButton
        {...rest}
        ref={attach}
        className={classes("culmen-emoji-picker", className)}
        icon={icon}
        size={size}
        disabled={disabled}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={trigger["aria-expanded"]}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          trigger.onPointerEnter();
        }}
        onFocus={(event) => {
          onFocus?.(event);
          trigger.onFocus();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          trigger.onBlur();
        }}
        onClick={(event) => {
          onClick?.(event);
          trigger.onClick(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          ignoreHeldEnter(event);
        }}
      />
      {loaded && (
        <loaded.EmojiPanel
          anchor={loaded.anchor}
          label={label}
          groups={loaded.groups}
          custom={custom}
          recent={recent}
          skinTone={skinTone ?? ownSkinTone}
          open={open !== null}
          onClose={close}
          onSkinToneChange={(next, details) => {
            onSkinToneChange?.(next, details);
            if (skinTone === undefined && !details.canceled) setOwnSkinTone(next);
          }}
          onSelect={(emoji, details) => onSelect?.(emoji, details)}
        />
      )}
    </>
  );
}
