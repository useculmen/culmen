"use client";

import {
  emojiPickerMessages,
  emojiRowOf,
  emojiRows,
  skinTones,
  moveEmoji,
  recentEmoji,
  searchEmoji,
  toneEmoji,
  type Emoji,
  type EmojiGroup,
  type EmojiMove,
  type SkinTone,
} from "@culmen/core";
import { changeFrom, isComposingKey } from "@culmen/core/controls";
import { createPopoverController } from "@ui-sdk/react/popover";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { useMessages } from "../locale/locale.tsx";
import { Popover } from "../popover/index.ts";
import { speakQuietly } from "../speak.ts";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { Toolbar } from "../toolbar/index.ts";
import type { EmojiPanelProps } from "./types.ts";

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

const none: readonly never[] = [];

function Drawn({ emoji, skinTone }: { emoji: Emoji; skinTone: SkinTone }) {
  return emoji.image ? (
    <img className="culmen-emoji-picker__image" src={emoji.image} alt="" />
  ) : (
    toneEmoji(emoji, skinTone)
  );
}

function PanelContent({
  label,
  groups: given,
  custom = none,
  recent = none,
  skinTone,
  onClose,
  onSkinToneChange,
  onSelect,
}: EmojiPanelProps) {
  const { t } = useMessages(emojiPickerMessages);
  const id = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const [view, setView] = useState({ columns: 8, row: 36, height: 288 });
  const [top, setTop] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  const steered = useRef(false);
  const customLabel = t("emojiPicker.custom");
  const recentLabel = t("emojiPicker.recent");
  const foundLabel = t("emojiPicker.found");
  const searching = query.trim() !== "";

  const groups = useMemo((): readonly EmojiGroup[] => {
    const known = [{ id: "custom", label: customLabel, emoji: custom }, ...given];
    return [
      { id: "recent", label: recentLabel, mark: "🕘", emoji: recentEmoji(known, recent) },
      ...known,
    ].filter(({ emoji }) => emoji.length > 0);
  }, [given, custom, recent, customLabel, recentLabel]);
  const listed = useMemo(
    () =>
      searching ? [{ id: "found", label: foundLabel, emoji: searchEmoji(groups, query) }] : groups,
    [groups, query, searching, foundLabel],
  );
  const grid = useMemo(() => emojiRows(listed, view.columns), [listed, view.columns]);
  const { rows } = grid;
  const first = Math.max(0, Math.floor(top / view.row) - rowsAround);
  const last = Math.ceil((top + view.height) / view.row) + rowsAround;
  const visible = rows.slice(first, last).map((row, at) => ({ row, place: first + at }));
  const currentGroup = rows[Math.min(rows.length - 1, Math.round(top / view.row))]?.group.id;
  const activePlace = emojiRowOf(rows, active);
  const activeRow = rows[activePlace];
  const activeEmoji =
    activeRow && "emoji" in activeRow ? activeRow.emoji[active - activeRow.start] : undefined;
  const isActiveDrawn = visible.some(({ place }) => place === activePlace);

  const cellId = (index: number) => `${id}-${index}`;
  const scrollTo = (next: number) => {
    viewport.current!.scrollTop = next;
    setTop(viewport.current!.scrollTop);
  };
  const reveal = (index: number) => {
    const { row, height } = view;
    const place = emojiRowOf(rows, index);
    if (place < 0) return;
    const lead = "label" in rows[place - 1]! ? place - 1 : place;
    const { scrollTop } = viewport.current!;
    if (lead * row < scrollTop) scrollTo(lead * row);
    else if ((place + 1) * row > scrollTop + height) scrollTo((place + 1) * row - height);
  };
  const search = (text: string) => {
    steered.current = false;
    setQuery(text);
    setActive(text.trim() ? 0 : -1);
    scrollTo(0);
  };
  const choose = (emoji: Emoji, event: Event) => {
    onSelect({ ...emoji, character: toneEmoji(emoji, skinTone) }, changeFrom("item-press", event));
    onClose();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (isComposingKey(event.nativeEvent)) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (activeEmoji) choose(activeEmoji, event.nativeEvent);
      return;
    }
    if (!moves.has(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const sideways = event.key === "ArrowLeft" || event.key === "ArrowRight";
    if (sideways && !steered.current) return;
    event.preventDefault();
    steered.current = true;
    const mirrored = getComputedStyle(viewport.current!).direction === "rtl";
    const key = mirrored
      ? ({ ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" }[event.key] ?? event.key)
      : event.key;
    const next = moveEmoji(grid, active, key as EmojiMove);
    setActive(next);
    reveal(next);
  };

  useLayoutEffect(() => {
    const element = viewport.current!;
    const measure = () => {
      const row = Number.parseFloat(getComputedStyle(element).lineHeight);
      if (!element.clientWidth || !row) return;
      setView({
        columns: Math.max(1, Math.floor(element.clientWidth / row)),
        row,
        height: element.clientHeight,
      });
    };
    const box = new ResizeObserver(measure);
    box.observe(element);
    measure();
    return () => box.disconnect();
  }, []);

  return (
    <>
      <input
        className="culmen-emoji-picker__search"
        type="search"
        role="combobox"
        autoComplete="off"
        aria-label={t("emojiPicker.search")}
        placeholder={t("emojiPicker.search")}
        aria-expanded="true"
        aria-haspopup="grid"
        aria-autocomplete="list"
        aria-controls={`${id}-grid`}
        aria-activedescendant={isActiveDrawn ? cellId(active) : undefined}
        value={query}
        onChange={(event) => search(event.currentTarget.value)}
        onKeyDown={onKeyDown}
      />
      {!searching && (
        <Toolbar.Root className="culmen-emoji-picker__groups" aria-label={t("emojiPicker.groups")}>
          {groups.map((group) => (
            <Toolbar.Button
              key={group.id}
              className="culmen-emoji-picker__group"
              aria-label={group.label}
              aria-current={currentGroup === group.id ? "true" : undefined}
              onClick={() => scrollTo(rows.findIndex((row) => row.id === group.id) * view.row)}
            >
              {group.mark ?? <Drawn emoji={group.emoji[0]!} skinTone={0} />}
            </Toolbar.Button>
          ))}
        </Toolbar.Root>
      )}
      <div
        ref={viewport}
        id={`${id}-grid`}
        className="culmen-emoji-picker__grid"
        role="grid"
        aria-label={label}
        aria-rowcount={rows.length}
        aria-colcount={view.columns}
        style={
          {
            "--culmen-emoji-picker-columns": view.columns,
            "--culmen-emoji-picker-rows": rows.length,
          } as CSSProperties
        }
        onScroll={(event) => setTop(event.currentTarget.scrollTop)}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse") event.preventDefault();
        }}
      >
        <div className="culmen-emoji-picker__space" role="presentation">
          {visible.map(({ row, place }) => (
            <div
              key={row.id}
              className="culmen-emoji-picker__row"
              role="row"
              aria-rowindex={place + 1}
              style={{ "--culmen-emoji-picker-place": place } as CSSProperties}
            >
              {"emoji" in row ? (
                row.emoji.map((emoji, at) => {
                  const index = row.start + at;
                  return (
                    <div
                      key={at}
                      id={cellId(index)}
                      className="culmen-emoji-picker__cell"
                      role="gridcell"
                      aria-label={emoji.name}
                      aria-selected={active === index}
                      onPointerMove={(event) => {
                        if (event.pointerType === "mouse") setActive(index);
                      }}
                      onClick={(event) => choose(emoji, event.nativeEvent)}
                    >
                      <Drawn emoji={emoji} skinTone={skinTone} />
                    </div>
                  );
                })
              ) : (
                <div
                  className="culmen-emoji-picker__label"
                  role="rowheader"
                  aria-colspan={view.columns}
                >
                  {row.group.label}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <p className="culmen-emoji-picker__empty" role="status" ref={speakQuietly}>
        {searching && grid.count === 0 ? t("emojiPicker.empty") : ""}
      </p>
      <div className="culmen-emoji-picker__footer">
        <span className="culmen-emoji-picker__name" aria-hidden="true">
          {activeEmoji?.name}
        </span>
        <ToggleGroup
          className="culmen-emoji-picker__tones"
          aria-label={t("emojiPicker.tone")}
          value={[String(skinTone)]}
          onValueChange={(value, details) => {
            const next = skinTones.find((one) => value.includes(String(one)));
            if (next === undefined) details.cancel();
            else onSkinToneChange(next, details);
          }}
        >
          {skinTones.map((one) => (
            <Toggle
              key={one}
              className="culmen-emoji-picker__tone"
              size="sm"
              value={String(one)}
              aria-label={t(toneNames[one])}
            >
              {toneEmoji(hand, one)}
            </Toggle>
          ))}
        </ToggleGroup>
      </div>
    </>
  );
}

export function EmojiPanel(props: EmojiPanelProps) {
  const { anchor, label, open, onClose } = props;
  const [controller] = useState(() => createPopoverController());
  const [opening, setOpening] = useState({ open, count: 0 });
  if (opening.open !== open) setOpening({ open, count: opening.count + (open ? 1 : 0) });
  useEffect(() => {
    if (open) void controller.open();
    else controller.close();
  }, [controller, open]);
  return (
    <Popover.Root
      controller={controller}
      onOpenChange={(next, { reason, event, cancel }) => {
        if (next) return;
        const isOnButton = event?.target instanceof Node && anchor.contains(event.target);
        if (isOnButton && (reason === "outside-press" || reason === "focus-out")) cancel();
        else onClose();
      }}
    >
      <Popover.Content
        className="culmen-emoji-picker__panel"
        anchor={anchor}
        align="start"
        aria-label={label}
        initialFocus={usesTouch() ? "content" : ".culmen-emoji-picker__search"}
        finalFocus={() => anchor}
      >
        <PanelContent key={opening.count} {...props} />
      </Popover.Content>
    </Popover.Root>
  );
}
