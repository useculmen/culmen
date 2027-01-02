import { createSignal, merge, omit, Show } from "solid-js";
import {
  emojiPickerMessages,
  type ChangeDetails,
  type Emoji,
  type EmojiGroup,
  type SkinTone,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/emoji-picker";
import { emojiAddIcon, type IconSource } from "@culmen/icons";
import { callHandler } from "../change.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { IconButton, type IconButtonProps } from "../icon-button/icon-button.tsx";
import { createLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";

type EmojiPickerSpecProps = SpecProps<typeof spec>;

export type EmojiPickerSize = NonNullable<EmojiPickerSpecProps["size"]>;

export type EmojiPickerProps = Omit<
  IconButtonProps,
  keyof EmojiPickerSpecProps | "icon" | "onSelect" | "aria-label" | "ref"
> &
  EmojiPickerSpecProps & {
    "aria-label"?: string | undefined;
    icon?: IconSource;
    load?: (() => Promise<readonly EmojiGroup[]>) | undefined;
    custom?: readonly Emoji[] | undefined;
    recent?: readonly string[] | undefined;
    skinTone?: SkinTone | undefined;
    defaultSkinTone?: SkinTone | undefined;
    onSkinToneChange?: ((skinTone: SkinTone, details: ChangeDetails) => void) | undefined;
    onSelect?: ((emoji: Emoji, details: ChangeDetails) => void) | undefined;
  };

const loadEnglish = () => import("@culmen/core/emoji").then(({ englishEmoji }) => englishEmoji);

export function EmojiPicker(props: EmojiPickerProps) {
  const { t } = useMessages(emojiPickerMessages);
  const merged = merge({ size: "md", disabled: false } as const, props);
  const rest = omit(
    merged,
    "aria-label",
    "class",
    "icon",
    "load",
    "custom",
    "recent",
    "skinTone",
    "defaultSkinTone",
    "onSkinToneChange",
    "onSelect",
  );
  const [ownSkinTone, setOwnSkinTone] = createSignal<SkinTone>();
  const popup = createLazyMenu(async () => {
    const [{ EmojiPanel }, groups] = await Promise.all([
      import("./emoji-panel.tsx"),
      (merged.load ?? loadEnglish)(),
    ]);
    return { EmojiPanel, groups };
  });
  let button!: HTMLButtonElement;
  return (
    <>
      <IconButton
        {...rest}
        ref={(element: HTMLButtonElement) => {
          button = element;
        }}
        class={["culmen-emoji-picker", merged.class]}
        icon={merged.icon ?? emojiAddIcon}
        aria-label={merged["aria-label"] ?? t("emojiPicker.label")}
        aria-haspopup="dialog"
        aria-expanded={popup.trigger["aria-expanded"]}
        onPointerEnter={(event) => {
          callHandler(props.onPointerEnter, event);
          popup.trigger.onPointerEnter();
        }}
        onFocusIn={(event) => {
          callHandler(props.onFocusIn, event);
          popup.trigger.onFocusIn();
        }}
        onFocusOut={(event) => {
          callHandler(props.onFocusOut, event);
          popup.trigger.onFocusOut();
        }}
        onKeyDown={(event) => {
          callHandler(props.onKeyDown, event);
          ignoreHeldEnter(event);
        }}
        onClick={(event) => {
          callHandler(props.onClick, event);
          popup.trigger.onClick(event);
        }}
      />
      <Show when={popup.loaded()} keyed>
        {({ EmojiPanel, groups }) => (
          <EmojiPanel
            anchor={button}
            label={merged["aria-label"] ?? t("emojiPicker.label")}
            groups={groups}
            custom={merged.custom ?? []}
            recent={merged.recent ?? []}
            skinTone={merged.skinTone ?? ownSkinTone() ?? merged.defaultSkinTone ?? 0}
            open={popup.open() !== null}
            onClose={popup.close}
            onSkinToneChange={(skinTone, details) => {
              merged.onSkinToneChange?.(skinTone, details);
              if (!details.canceled) setOwnSkinTone(skinTone);
            }}
            onSelect={(emoji, details) => merged.onSelect?.(emoji, details)}
          />
        )}
      </Show>
    </>
  );
}
