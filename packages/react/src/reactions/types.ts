import type {
  ChangeDetails,
  EmojiGroup,
  Reaction,
  ReactionChange,
  ReactionChoice,
} from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface ReactionsProps extends Omit<ComponentPropsWithRef<"div">, "role" | "children"> {
  reactions: readonly Reaction[];
  choices?: readonly ReactionChoice[] | undefined;
  anyEmoji?: boolean | (() => Promise<readonly EmojiGroup[]>) | undefined;
  onReact?: ((change: ReactionChange, details: ChangeDetails) => void) | undefined;
}
