"use client";

import {
  describeReaction,
  isSameEmoji,
  reactionChoices,
  reactionCount,
  reactionsMessages,
  type SkinTone,
  type Reaction,
  type ReactionChoice,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { emojiAddIcon, searchIcon } from "@culmen/icons";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { flushSync } from "react-dom";
import { classes } from "../classes.ts";
import { loadEmojiPanel } from "../emoji-picker/load.ts";
import { useHint } from "../icon-button/hint.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { mergeRefs } from "../refs.ts";
import type { ReactionsProps } from "./types.ts";

function ReactionMark({
  reaction,
  choice,
  onPress,
}: {
  reaction: Reaction;
  choice: ReactionChoice | undefined;
  onPress: ((event: MouseEvent) => void) | undefined;
}) {
  const { locale, t } = useMessages(reactionsMessages);
  const { name, hint } = describeReaction({ ...choice, ...reaction }, t, locale);
  const { anchor, tip } = useHint<HTMLElement>(hint);
  const count = reactionCount(reaction);
  const content = (
    <>
      <span className="culmen-reactions__emoji" aria-hidden="true">
        {reaction.emoji}
      </span>
      {count > 1 && (
        <span className="culmen-reactions__count" aria-hidden="true">
          {new Intl.NumberFormat(locale).format(count)}
        </span>
      )}
    </>
  );
  return (
    <>
      {onPress ? (
        <button
          ref={(element) => {
            anchor.current = element;
          }}
          className="culmen-reactions__reaction"
          type="button"
          aria-pressed={reaction.mine ?? false}
          aria-label={name}
          onClick={onPress}
        >
          {content}
        </button>
      ) : (
        <span ref={anchor} className="culmen-reactions__reaction" role="img" aria-label={name}>
          {content}
        </span>
      )}
      {tip}
    </>
  );
}

function ChoiceButton({
  choice,
  pressed,
  onPress,
}: {
  choice: ReactionChoice;
  pressed: boolean;
  onPress: (event: MouseEvent) => void;
}) {
  const { anchor, tip } = useHint<HTMLButtonElement>(choice.label);
  return (
    <>
      <button
        ref={anchor}
        className="culmen-reactions__choice"
        type="button"
        aria-pressed={pressed}
        aria-label={choice.label}
        onClick={onPress}
      >
        <span className="culmen-reactions__emoji" aria-hidden="true">
          {choice.emoji}
        </span>
      </button>
      {tip}
    </>
  );
}

export function Reactions({
  reactions,
  choices: givenChoices,
  anyEmoji,
  onReact,
  className,
  ref,
  "aria-label": label,
  onKeyDown,
  onFocus,
  onBlur,
  ...rest
}: ReactionsProps) {
  const { t } = useMessages(reactionsMessages);
  const [open, setOpen] = useState(false);
  const choicesId = useId();
  const [skinTone, setSkinTone] = useState<SkinTone>(0);
  const addButton = useRef<HTMLButtonElement>(null);
  const picker = useLazyMenu(addButton, () =>
    loadEmojiPanel(typeof anyEmoji === "function" ? anyEmoji : undefined),
  );
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const focused = useRef<Element>(null);
  const choices = givenChoices ?? reactionChoices(t);
  const changeOf = (emoji: string) => {
    const shown = reactions.find((reaction) => isSameEmoji(reaction.emoji, emoji));
    return { emoji: shown?.emoji ?? emoji, reacted: shown?.mine !== true };
  };
  const react = (emoji: string, event: MouseEvent) =>
    onReact?.(changeOf(emoji), changeFrom("item-press", event.nativeEvent));
  const toggleChoices = (next: boolean) => {
    flushSync(() => setOpen(next));
    if (next) root.current!.querySelector<HTMLElement>(".culmen-reactions__choice")?.focus();
    else addButton.current?.focus();
  };

  useLayoutEffect(() => {
    if (focused.current?.isConnected !== false) return;
    focused.current = null;
    addButton.current?.focus();
  });

  useEffect(() => {
    if (!open) return;
    const closeOutside = ({ target }: PointerEvent) => {
      if (!(target instanceof Node) || root.current!.contains(target)) return;
      focused.current = null;
      setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  return (
    <>
      <div
        {...rest}
        ref={attach}
        className={classes("culmen-reactions", className)}
        role="group"
        aria-label={label ?? t("reactions.label")}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          ignoreHeldEnter(event);
          if (event.key !== "Escape" || !open) return;
          event.stopPropagation();
          toggleChoices(false);
        }}
        onFocus={(event) => {
          onFocus?.(event);
          focused.current = event.target;
        }}
        onBlur={(event) => {
          onBlur?.(event);
          if (document.activeElement !== event.target) focused.current = null;
          const next = event.relatedTarget;
          if (next instanceof Node && !root.current!.contains(next)) setOpen(false);
        }}
      >
        {reactions.map((reaction) => (
          <ReactionMark
            key={`${onReact ? "button" : "image"} ${reaction.emoji}`}
            reaction={reaction}
            choice={choices.find(({ emoji }) => isSameEmoji(emoji, reaction.emoji))}
            onPress={onReact && ((event) => react(reaction.emoji, event))}
          />
        ))}
        {onReact && (
          <IconButton
            ref={addButton}
            className="culmen-reactions__add"
            icon={emojiAddIcon}
            size="sm"
            aria-label={t("reactions.add")}
            aria-expanded={open}
            aria-controls={open ? choicesId : undefined}
            onBlur={picker.trigger.onBlur}
            onClick={() => toggleChoices(!open)}
          />
        )}
        {onReact && open && (
          <div
            id={choicesId}
            className="culmen-reactions__choices"
            role="group"
            aria-label={t("reactions.choose")}
          >
            {choices.map((choice) => (
              <ChoiceButton
                key={choice.emoji}
                choice={choice}
                pressed={!changeOf(choice.emoji).reacted}
                onPress={(event) => {
                  react(choice.emoji, event);
                  toggleChoices(false);
                }}
              />
            ))}
            {anyEmoji && (
              <IconButton
                className="culmen-reactions__any"
                icon={searchIcon}
                size="sm"
                aria-label={t("reactions.any")}
                aria-haspopup="dialog"
                onPointerEnter={picker.trigger.onPointerEnter}
                onFocus={picker.trigger.onFocus}
                onClick={(event) => {
                  toggleChoices(false);
                  picker.trigger.onClick(event);
                }}
              />
            )}
          </div>
        )}
      </div>
      {onReact && picker.loaded && (
        <picker.loaded.EmojiPanel
          anchor={picker.loaded.anchor}
          label={t("reactions.any")}
          groups={picker.loaded.groups}
          skinTone={skinTone}
          open={picker.open !== null}
          onClose={picker.close}
          onSkinToneChange={setSkinTone}
          onSelect={({ character, name }, details) =>
            onReact({ ...changeOf(character), label: name }, details)
          }
        />
      )}
    </>
  );
}
