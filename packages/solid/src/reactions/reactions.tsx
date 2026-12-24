import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  flush,
  For,
  omit,
  onCleanup,
  Show,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  describeReaction,
  isSameEmoji,
  reactionChoices,
  reactionCount,
  reactionsMessages,
  type ChangeDetails,
  type EmojiGroup,
  type EmojiTone,
  type Reaction,
  type ReactionChange,
  type ReactionChoice,
} from "@culmen/core";
import { emojiAddIcon, searchIcon } from "@culmen/icons";
import { changeFrom, watchHint } from "@culmen/core/controls";
import { callHandler } from "../change.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import type { IconTooltip } from "../icon-button/icon-tooltip.tsx";
import { createLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";

export interface ReactionsProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "role" | "children"
> {
  reactions: readonly Reaction[];
  choices?: readonly ReactionChoice[] | undefined;
  anyEmoji?: boolean | (() => Promise<readonly EmojiGroup[]>) | undefined;
  onReact?: ((change: ReactionChange, details: ChangeDetails) => void) | undefined;
}

function createHint(text: () => string) {
  const [hint, setHint] = createSignal<{ Tip: typeof IconTooltip; anchor: HTMLElement }>();
  let wanted = false;
  let stop: (() => void) | undefined;
  onCleanup(() => {
    wanted = false;
    stop?.();
  });
  const ref = (anchor: HTMLElement) => {
    stop = watchHint(anchor, (shown) => {
      wanted = shown;
      if (!shown) return void setHint(undefined);
      void import("../icon-button/icon-tooltip.tsx").then(({ IconTooltip: Tip }) => {
        if (wanted) setHint({ Tip, anchor });
      });
    });
  };
  const view = () => (
    <Show when={hint()} keyed>
      {({ Tip, anchor }) => (
        <Tip anchor={anchor} open onClose={() => setHint(undefined)} text={text()} />
      )}
    </Show>
  );
  return { ref, view };
}

export function Reactions(props: ReactionsProps) {
  const { locale, t } = useMessages(reactionsMessages);
  const rest = omit(props, "reactions", "choices", "anyEmoji", "onReact", "class", "aria-label");
  const [open, setOpen] = createSignal(false);
  const choicesId = createUniqueId();
  const [tone, setTone] = createSignal<EmojiTone>(0);
  const picker = createLazyMenu(async () => {
    const { anyEmoji } = props;
    const [{ EmojiPanel }, groups] = await Promise.all([
      import("../emoji-picker/emoji-panel.tsx"),
      typeof anyEmoji === "function"
        ? anyEmoji()
        : import("@culmen/core/emoji").then(({ englishEmoji }) => englishEmoji),
    ]);
    return { EmojiPanel, groups };
  });
  let root: HTMLDivElement | undefined;
  const choices = createMemo(() => props.choices ?? reactionChoices(t));
  const shown = (emoji: string) =>
    props.reactions.find((reaction) => isSameEmoji(reaction.emoji, emoji));
  const isMine = (emoji: string) => shown(emoji)?.mine === true;
  const changeOf = (emoji: string) => ({
    emoji: shown(emoji)?.emoji ?? emoji,
    reacted: !isMine(emoji),
  });
  const react = (emoji: string, event: Event) =>
    props.onReact?.(changeOf(emoji), changeFrom("item-press", event));
  const focus = (part: string) =>
    root?.querySelector<HTMLElement>(`.culmen-reactions__${part}`)?.focus();
  createEffect(
    () => {
      props.reactions.forEach(({ emoji }) => emoji);
      return root?.contains(document.activeElement) ? document.activeElement : null;
    },
    (focused) => {
      if (focused && !focused.isConnected) focus("add");
    },
  );
  const closeOutside = ({ target }: PointerEvent) => {
    if (target instanceof Node && !root?.contains(target)) setOpen(false);
  };
  createEffect(open, (isOpen) => {
    if (!isOpen) return;
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  });
  const toggleChoices = (next: boolean) => {
    setOpen(next);
    flush();
    focus(next ? "choice" : "add");
  };

  return (
    <div
      {...rest}
      ref={root}
      class={["culmen-reactions", props.class]}
      role="group"
      aria-label={props["aria-label"] ?? t("reactions.label")}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        ignoreHeldEnter(event);
        if (event.key !== "Escape" || !open()) return;
        event.stopPropagation();
        toggleChoices(false);
      }}
      onFocusOut={(event) => {
        callHandler(props.onFocusOut, event);
        const next = event.relatedTarget;
        if (next instanceof Node && !root?.contains(next)) setOpen(false);
      }}
    >
      <For each={props.reactions} keyed={(reaction) => reaction.emoji}>
        {(reaction) => {
          const described = createMemo(() => {
            const { emoji } = reaction();
            const choice = choices().find((offered) => isSameEmoji(offered.emoji, emoji));
            return describeReaction({ ...choice, ...reaction() }, t, locale());
          });
          const hint = createHint(() => described().hint);
          const content = () => (
            <>
              <span class="culmen-reactions__emoji" aria-hidden="true">
                {reaction().emoji}
              </span>
              <Show when={reactionCount(reaction()) > 1}>
                <span class="culmen-reactions__count" aria-hidden="true">
                  {new Intl.NumberFormat(locale()).format(reactionCount(reaction()))}
                </span>
              </Show>
              {hint.view()}
            </>
          );
          return (
            <Show
              when={props.onReact}
              fallback={
                <span
                  ref={hint.ref}
                  class="culmen-reactions__reaction"
                  role="img"
                  aria-label={described().name}
                >
                  {content()}
                </span>
              }
            >
              <button
                ref={hint.ref}
                class="culmen-reactions__reaction"
                type="button"
                aria-pressed={reaction().mine ? "true" : "false"}
                aria-label={described().name}
                onClick={(event) => react(reaction().emoji, event)}
              >
                {content()}
              </button>
            </Show>
          );
        }}
      </For>
      <Show when={props.onReact}>
        <IconButton
          class="culmen-reactions__add"
          icon={emojiAddIcon}
          size="sm"
          aria-label={t("reactions.add")}
          aria-expanded={open() ? "true" : "false"}
          aria-controls={open() ? choicesId : undefined}
          onFocusOut={picker.trigger.onFocusOut}
          onClick={() => toggleChoices(!open())}
        />
        <Show when={open()}>
          <div
            id={choicesId}
            class="culmen-reactions__choices"
            role="group"
            aria-label={t("reactions.choose")}
          >
            <For each={choices()}>
              {(choice) => {
                const hint = createHint(() => choice.label);
                return (
                  <button
                    ref={hint.ref}
                    class="culmen-reactions__choice"
                    type="button"
                    aria-pressed={isMine(choice.emoji) ? "true" : "false"}
                    aria-label={choice.label}
                    onClick={(event) => {
                      react(choice.emoji, event);
                      toggleChoices(false);
                    }}
                  >
                    <span class="culmen-reactions__emoji" aria-hidden="true">
                      {choice.emoji}
                    </span>
                    {hint.view()}
                  </button>
                );
              }}
            </For>
            <Show when={props.anyEmoji}>
              <IconButton
                class="culmen-reactions__any"
                icon={searchIcon}
                size="sm"
                aria-label={t("reactions.any")}
                aria-haspopup="dialog"
                onPointerEnter={picker.trigger.onPointerEnter}
                onFocusIn={picker.trigger.onFocusIn}
                onClick={(event) => {
                  toggleChoices(false);
                  picker.trigger.onClick(event);
                }}
              />
            </Show>
          </div>
        </Show>
        <Show when={picker.loaded()} keyed>
          {({ EmojiPanel, groups }) => (
            <EmojiPanel
              anchor={root!.querySelector<HTMLElement>(".culmen-reactions__add")!}
              label={t("reactions.any")}
              groups={groups}
              custom={[]}
              recent={[]}
              tone={tone()}
              open={picker.open() !== null}
              onClose={picker.close}
              onToneChange={setTone}
              onSelect={({ character, name }, details) =>
                props.onReact?.({ ...changeOf(character), label: name }, details)
              }
            />
          )}
        </Show>
      </Show>
    </div>
  );
}
