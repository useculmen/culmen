import type { ChangeDetails, Emoji, EmojiGroup, SkinTone, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/emoji-picker";
import type { IconSource } from "@culmen/icons";
import type { IconButtonProps } from "../icon-button/types.ts";

type EmojiPickerSpecProps = SpecProps<typeof spec>;

export interface EmojiPickerProps
  extends
    EmojiPickerSpecProps,
    Omit<IconButtonProps, keyof EmojiPickerSpecProps | "icon" | "onSelect" | "aria-label"> {
  "aria-label"?: string | undefined;
  icon?: IconSource | undefined;
  load?: (() => Promise<readonly EmojiGroup[]>) | undefined;
  custom?: readonly Emoji[] | undefined;
  recent?: readonly string[] | undefined;
  skinTone?: SkinTone | undefined;
  defaultSkinTone?: SkinTone | undefined;
  onSkinToneChange?: ((skinTone: SkinTone, details: ChangeDetails) => void) | undefined;
  onSelect?: ((emoji: Emoji, details: ChangeDetails) => void) | undefined;
}

export interface EmojiPanelProps {
  anchor: HTMLElement;
  label: string;
  groups: readonly EmojiGroup[];
  custom?: readonly Emoji[] | undefined;
  recent?: readonly string[] | undefined;
  skinTone: SkinTone;
  open: boolean;
  onClose: () => void;
  onSkinToneChange: (skinTone: SkinTone, details: ChangeDetails) => void;
  onSelect: (emoji: Emoji, details: ChangeDetails) => void;
}
