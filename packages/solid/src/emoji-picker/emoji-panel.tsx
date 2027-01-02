import { isComposingKey } from "@culmen/core/controls";
import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  onSettled,
  Show,
} from "solid-js";
import {
  emojiPickerMessages,
  emojiRowOf,
  emojiRows,
  skinTones,
  moveEmoji,
  recentEmoji,
  searchEmoji,
  toneEmoji,
  type ChangeDetails,
  type Emoji,
  type EmojiGroup,
  type EmojiMove,
  type EmojiRow,
  type SkinTone,
} from "@culmen/core";
import { createPopoverController } from "@ui-sdk/solid/popover";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { Popover } from "../popover/popover.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { Toolbar } from "../toolbar/toolbar.tsx";
import { createSpeaker } from "../speaker.ts";

export interface EmojiPanelProps {
  anchor: HTMLElement;
  label: string;
  groups: readonly EmojiGroup[];
  custom: readonly Emoji[];
  recent: readonly string[];
  skinTone: SkinTone;
  open: boolean;
  onClose: () => void;
  onSkinToneChange: (skinTone: SkinTone, details: ChangeDetails) => void;
  onSelect: (emoji: Emoji, details: ChangeDetails) => void;
}

const usesTouch = () => matchMedia("(any-pointer: coarse)").matches;

const hand: Emoji = { character: "✋", name: "", tones: true };

const toneNames = [
  "emojiPicker.tone0",
  "emojiPicker.tone1",
  "emojiPicker.tone2",
  "emojiPicker.tone3",
  "emojiPicker.tone4",
  "emojiPicker.tone5",
] as const;

const moves = new Set<string>(["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"]);

const rowsAround = 3;

const cellsOf = (row: EmojiRow) =>
  "emoji" in row ? row.emoji.map((emoji, at) => ({ emoji, index: row.start + at })) : [];

function Drawn(props: { emoji: Emoji; skinTone: SkinTone }) {
  return (
    <Show when={props.emoji.image} fallback={toneEmoji(props.emoji, props.skinTone)}>
      {(image) => <img class="culmen-emoji-picker__image" src={image()} alt="" />}
    </Show>
  );
}

function PanelContent(props: EmojiPanelProps) {
  const { t } = useMessages(emojiPickerMessages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const id = createUniqueId();
  const [query, setQuery] = createSignal("");
  const [active, setActive] = createSignal(-1);
  const [view, setView] = createSignal({ columns: 8, row: 36, height: 288 });
  const [top, setTop] = createSignal(0);
  let viewport!: HTMLDivElement;
  let steered = false;

  const groups = createMemo((): readonly EmojiGroup[] => {
    const known = [
      { id: "custom", label: t("emojiPicker.custom"), emoji: props.custom },
      ...props.groups,
    ];
    const recent = recentEmoji(known, props.recent);
    return [
      { id: "recent", label: t("emojiPicker.recent"), mark: "🕘", emoji: recent },
      ...known,
    ].filter(({ emoji }) => emoji.length > 0);
  });
  const searching = () => query().trim() !== "";
  const grid = createMemo(() =>
    emojiRows(
      searching()
        ? [
            {
              id: "found",
              label: t("emojiPicker.found"),
              emoji: searchEmoji(groups(), query()),
            },
          ]
        : groups(),
      view().columns,
    ),
  );
  const visible = createMemo(() => {
    const { row, height } = view();
    const first = Math.max(0, Math.floor(top() / row) - rowsAround);
    const last = Math.ceil((top() + height) / row) + rowsAround;
    return grid()
      .rows.slice(first, last)
      .map((shown, at) => ({ shown, place: first + at }));
  });
  const currentGroup = createMemo(
    () => grid().rows[Math.min(grid().rows.length - 1, Math.round(top() / view().row))]?.group.id,
  );
  const activePlace = createMemo(() => emojiRowOf(grid().rows, active()));
  const isActiveDrawn = () => visible().some(({ place }) => place === activePlace());
  const activeEmoji = createMemo(() => {
    const row = grid().rows[activePlace()];
    return row && "emoji" in row ? row.emoji[active() - row.start] : undefined;
  });

  const cellId = (index: number) => `${id}-${index}`;
  const scrollTo = (next: number) => {
    viewport.scrollTop = next;
    setTop(viewport.scrollTop);
  };
  const reveal = (index: number) => {
    const { row, height } = view();
    const place = emojiRowOf(grid().rows, index);
    if (place < 0) return;
    const lead = "label" in grid().rows[place - 1]! ? place - 1 : place;
    if (lead * row < viewport.scrollTop) scrollTo(lead * row);
    else if ((place + 1) * row > viewport.scrollTop + height) scrollTo((place + 1) * row - height);
  };
  const activate = (index: number) => {
    setActive(index);
    reveal(index);
  };
  const choose = (emoji: Emoji, event: Event) => {
    props.onSelect(
      { ...emoji, character: toneEmoji(emoji, props.skinTone) },
      changeFrom("item-press", event),
    );
    props.onClose();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (isComposingKey(event)) return;
    if (event.key === "Enter") {
      event.preventDefault();
      const emoji = activeEmoji();
      if (emoji) choose(emoji, event);
      return;
    }
    if (!moves.has(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const sideways = event.key === "ArrowLeft" || event.key === "ArrowRight";
    if (sideways && !steered) return;
    event.preventDefault();
    steered = true;
    const mirrored = getComputedStyle(viewport).direction === "rtl";
    const key = mirrored
      ? ({ ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" }[event.key] ?? event.key)
      : event.key;
    activate(moveEmoji(grid(), active(), key as EmojiMove));
  };

  onSettled(() => {
    const measure = () => {
      const style = getComputedStyle(viewport);
      const row = Number.parseFloat(style.lineHeight);
      if (!viewport.clientWidth || !row) return;
      setView({
        columns: Math.max(1, Math.floor(viewport.clientWidth / row)),
        row,
        height: viewport.clientHeight,
      });
    };
    const box = new ResizeObserver(measure);
    box.observe(viewport);
    measure();
    return () => box.disconnect();
  });
  createEffect(query, (text) => {
    steered = false;
    setActive(text.trim() ? 0 : -1);
    scrollTo(0);
  });

  return (
    <>
      <input
        class="culmen-emoji-picker__search"
        type="search"
        role="combobox"
        autocomplete="off"
        aria-label={t("emojiPicker.search")}
        placeholder={t("emojiPicker.search")}
        aria-expanded="true"
        aria-haspopup="grid"
        aria-autocomplete="list"
        aria-controls={`${id}-grid`}
        aria-activedescendant={isActiveDrawn() ? cellId(active()) : undefined}
        value={query()}
        onInput={(event) => setQuery(event.currentTarget.value)}
        onKeyDown={onKeyDown}
      />
      <Show when={!searching()}>
        <Toolbar.Root class="culmen-emoji-picker__groups" aria-label={t("emojiPicker.groups")}>
          <For each={groups()} keyed={(group) => group.id}>
            {(group) => (
              <Toolbar.Button
                class="culmen-emoji-picker__group"
                aria-label={group().label}
                aria-current={currentGroup() === group().id ? "true" : undefined}
                onClick={() =>
                  scrollTo(grid().rows.findIndex((row) => row.id === group().id) * view().row)
                }
              >
                <Show
                  when={group().mark}
                  fallback={<Drawn emoji={group().emoji[0]!} skinTone={0} />}
                >
                  {group().mark}
                </Show>
              </Toolbar.Button>
            )}
          </For>
        </Toolbar.Root>
      </Show>
      <div
        ref={viewport}
        id={`${id}-grid`}
        class="culmen-emoji-picker__grid"
        role="grid"
        aria-label={props.label}
        aria-rowcount={grid().rows.length}
        aria-colcount={view().columns}
        style={{
          "--culmen-emoji-picker-columns": view().columns,
          "--culmen-emoji-picker-rows": grid().rows.length,
        }}
        onScroll={(event) => setTop(event.currentTarget.scrollTop)}
        onPointerDown={(event) => event.pointerType === "mouse" && event.preventDefault()}
      >
        <div class="culmen-emoji-picker__space" role="presentation">
          <For each={visible()} keyed={({ shown }) => shown.id}>
            {(entry) => {
              const row = () => entry().shown;
              return (
                <div
                  class="culmen-emoji-picker__row"
                  role="row"
                  aria-rowindex={entry().place + 1}
                  style={{ "--culmen-emoji-picker-place": entry().place }}
                >
                  <Show
                    when={"emoji" in row()}
                    fallback={
                      <div
                        class="culmen-emoji-picker__label"
                        role="rowheader"
                        aria-colspan={view().columns}
                      >
                        {row().group.label}
                      </div>
                    }
                  >
                    <For each={cellsOf(row())} keyed={false}>
                      {(cell) => (
                        <div
                          id={cellId(cell().index)}
                          class="culmen-emoji-picker__cell"
                          role="gridcell"
                          aria-label={cell().emoji.name}
                          aria-selected={active() === cell().index ? "true" : "false"}
                          onPointerMove={(event) => {
                            if (event.pointerType === "mouse") setActive(cell().index);
                          }}
                          onClick={(event) => choose(cell().emoji, event)}
                        >
                          <Drawn emoji={cell().emoji} skinTone={props.skinTone} />
                        </div>
                      )}
                    </For>
                  </Show>
                </div>
              );
            }}
          </For>
        </div>
      </div>
      <p class="culmen-emoji-picker__empty" role="status" ref={speaker}>
        {searching() && grid().count === 0 ? t("emojiPicker.empty") : ""}
      </p>
      <div class="culmen-emoji-picker__footer">
        <span class="culmen-emoji-picker__name" aria-hidden="true">
          {activeEmoji()?.name}
        </span>
        <ToggleGroup
          class="culmen-emoji-picker__tones"
          aria-label={t("emojiPicker.tone")}
          value={[String(props.skinTone)]}
          onValueChange={(value, details) => {
            const next = skinTones.find((skinTone) => value.includes(String(skinTone)));
            if (next === undefined) details.cancel();
            else props.onSkinToneChange(next, details);
          }}
        >
          <For each={skinTones}>
            {(skinTone) => (
              <Toggle
                class="culmen-emoji-picker__tone"
                size="sm"
                value={String(skinTone)}
                aria-label={t(toneNames[skinTone])}
              >
                {toneEmoji(hand, skinTone)}
              </Toggle>
            )}
          </For>
        </ToggleGroup>
      </div>
    </>
  );
}

export function EmojiPanel(props: EmojiPanelProps) {
  const controller = createPopoverController();
  const opening = createMemo((count: number = 1) => count + (props.open ? 1 : 0));
  createEffect(
    () => props.open,
    (open) => {
      if (open) void controller.open();
      else controller.close();
    },
  );
  return (
    <Popover.Root
      controller={controller}
      onOpenChange={(open, { reason, event, cancel }) => {
        if (open) return;
        const isOnButton = event?.target instanceof Node && props.anchor.contains(event.target);
        if (isOnButton && (reason === "outside-press" || reason === "focus-out")) cancel();
        else props.onClose();
      }}
    >
      <Popover.Content
        class="culmen-emoji-picker__panel"
        anchor={props.anchor}
        align="start"
        aria-label={props.label}
        initialFocus={usesTouch() ? "content" : ".culmen-emoji-picker__search"}
        finalFocus={() => props.anchor}
      >
        <Show when={opening()} keyed>
          <PanelContent {...props} />
        </Show>
      </Popover.Content>
    </Popover.Root>
  );
}
