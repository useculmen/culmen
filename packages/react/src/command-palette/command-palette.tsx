"use client";

import {
  commandPaletteMessages,
  countPaletteCommands,
  createChange,
  paletteCommands,
  paletteFilter,
  takePaletteRows,
  type ChangeDetails,
  type PaletteEntry,
} from "@culmen/core";
import { attributed, changeFrom, createTextRestore } from "@culmen/core/controls";
import { generateIcon, searchIcon } from "@culmen/icons";
import { useAsyncOptions } from "@ui-sdk/react/async-options";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandList,
  CommandStatus,
  type CommandData,
  type CommandStatusState,
} from "@ui-sdk/react/command";
import { Dialog, DialogContent } from "@ui-sdk/react/dialog";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { classes } from "../classes.ts";
import { defined } from "../defined.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useSpeaker } from "../speak.ts";
import { rememberText } from "../text-change.ts";
import { useModel } from "./ask-model.ts";
import { Rows } from "./palette-rows.tsx";
import type { CommandPaletteProps } from "./types.ts";

const step = 50;

function Status({ children }: { children: (state: CommandStatusState) => ReactNode }) {
  const region = useSpeaker<HTMLDivElement>(() => ({ level: "quiet", lasting: true }));
  return (
    <CommandStatus className="culmen-command-palette__status" ref={region}>
      {children}
    </CommandStatus>
  );
}

export function CommandPalette({
  className,
  items,
  search,
  model,
  onAction,
  open: givenOpen,
  defaultOpen = false,
  onOpenChange,
  query: givenQuery,
  defaultQuery,
  onQueryChange,
  pages,
  defaultPages,
  onPagesChange,
  shortcut,
  inline = false,
  label: givenLabel,
  placeholder,
  empty,
  finalFocus,
  ref,
  ...rest
}: CommandPaletteProps) {
  const { t } = useMessages(commandPaletteMessages);
  const label = givenLabel ?? t("commandPalette.label");
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [limit, setLimit] = useState(step);
  const [text, setText] = useState(defaultQuery ?? "");
  const [depth, setDepth] = useState(defaultPages?.length ?? 0);
  const open = givenOpen ?? ownOpen;
  const change = (next: boolean, details: ChangeDetails) => {
    onOpenChange?.(next, details);
    if (details.canceled) return;
    setOwnOpen(next);
    setLimit(step);
    if (next) return;
    setText(defaultQuery ?? "");
    setDepth(defaultPages?.length ?? 0);
  };

  const query = givenQuery ?? text;
  const wantedText = query.trim();
  const atTop = (pages?.length ?? depth) === 0;
  const found = useAsyncOptions(
    async (wanted: string, context: { signal: AbortSignal }) => [
      ...((await search?.(wanted, context)) ?? []),
    ],
    { minLength: 1 },
  );
  const { setQuery, reload } = found;
  const searching = search !== undefined && atTop && wantedText !== "";
  const searched = found.query === query ? found.status : "loading";
  const status = searching ? searched : "idle";
  const toFind = search !== undefined && open ? (atTop ? query : "") : undefined;
  const lastToFind = useRef<string>(undefined);
  useEffect(() => {
    const before = lastToFind.current;
    lastToFind.current = toFind;
    if (toFind === undefined) return;
    setQuery(toFind);
    if (before === undefined) reload();
  }, [toFind, setQuery, reload]);

  const results = searching && status !== "error" ? found.items : undefined;
  const commands = useMemo(() => paletteCommands(items, results ?? []), [items, results]);
  const words = model !== undefined && atTop ? wantedText : "";
  const { answer, press } = useModel(model, words, open);
  const askLabel =
    words === "" ? undefined : (answer?.wanted?.text ?? t("commandPalette.ask", { words }));
  const entries = useMemo((): PaletteEntry[] => {
    if (askLabel === undefined) return commands.entries;
    const item = { value: commands.askKey, label: askLabel };
    return [...commands.entries, { ...item, item: { ...item, icon: generateIcon }, isPlain: true }];
  }, [commands, askLabel]);
  const keepsResults = status === "idle";
  const filter = useMemo(() => paletteFilter(commands, keepsResults), [commands, keepsResults]);
  const isLive = search !== undefined || model !== undefined;

  const [restore] = useState(createTextRestore);
  const input = useRef<HTMLInputElement>(null);
  const attachInput = useMemo(
    () => mergeRefs<HTMLInputElement | null>(input, rememberText(restore)),
    [input, restore],
  );
  const changeQuery = (next: string, details: ChangeDetails) => {
    attributed(onQueryChange)(next, details);
    if (details.canceled && details.reason === "input-change" && input.current)
      restore.restore(input.current, givenQuery ?? "");
    restore.forget();
    if (!details.canceled) setText(next);
  };
  const changePages = (keys: string[], details: ChangeDetails) => {
    onPagesChange?.(keys.map(commands.valueOf), details);
    if (!details.canceled) setDepth(keys.length);
  };

  const statusText = (state: CommandStatusState) => {
    if (answer?.status === "found")
      return (
        <>
          <span className="culmen-command-palette__chosen">{answer.wanted!.text}. </span>
          {t("commandPalette.found")}
        </>
      );
    if (answer?.status === "loading") return t("commandPalette.asking");
    if (answer)
      return t(answer.status === "unknown" ? "commandPalette.unknown" : "commandPalette.error");
    if (state.status === "loading") return t("commandPalette.loading");
    return state.status === "error" ? t("commandPalette.error") : null;
  };

  const content = useRef<HTMLDivElement>(null);
  const attachContent = useMemo(() => mergeRefs<HTMLDivElement | null>(content, ref), [ref]);
  useShortcut(
    shortcut,
    (event) => change(!open, changeFrom("shortcut", event)),
    open ? { layer: content } : {},
  );

  return (
    <Dialog open={open} onOpenChange={attributed(change)} modal={!inline}>
      <DialogContent
        {...(rest as ComponentProps<typeof DialogContent>)}
        ref={attachContent}
        className={classes("culmen-command-palette", className)}
        aria-label={label}
        inline={inline}
        {...defined({ finalFocus })}
      >
        <Command
          {...defined({ query: givenQuery, defaultQuery, pages, defaultPages })}
          {...(isLive && { status: answer?.status === "loading" ? "loading" : status, filter })}
          className="culmen-command-palette__command"
          items={entries as CommandData}
          onQueryChange={changeQuery}
          onPagesChange={attributed(changePages)}
          onValueChange={(_value, { index }) => {
            if (index > limit - step / 2) setLimit(index + step);
          }}
          onAction={(value, { source, event }) => {
            if (value === commands.askKey) {
              if (!press(event)) return;
            } else onAction?.(commands.valueOf(value));
            change(false, createChange("item-press", { source, event }));
          }}
        >
          <div className="culmen-command-palette__search">
            <Icon icon={searchIcon} className="culmen-command-palette__icon" decorative />
            <CommandInput
              ref={attachInput}
              className="culmen-command-palette__input"
              aria-label={label}
              placeholder={placeholder ?? t("commandPalette.placeholder")}
            />
          </div>
          <CommandList
            className="culmen-command-palette__list"
            onScroll={({ currentTarget }) => {
              const { scrollHeight, scrollTop, clientHeight } = currentTarget;
              const isFull = currentTarget.querySelectorAll('[role="option"]').length >= limit;
              if (isFull && scrollHeight - scrollTop < 2 * clientHeight)
                setLimit((count) => count + step);
            }}
          >
            {(state) => {
              const shown = state.items as PaletteEntry[];
              return (
                <Rows
                  rows={takePaletteRows(shown, limit)}
                  partial={countPaletteCommands(shown) > limit}
                  query={wantedText}
                />
              );
            }}
          </CommandList>
          <CommandEmpty className="culmen-command-palette__empty">
            {(state) =>
              state.empty && status === "idle" ? (empty ?? t("commandPalette.empty")) : null
            }
          </CommandEmpty>
          {isLive && <Status>{statusText}</Status>}
        </Command>
      </DialogContent>
    </Dialog>
  );
}
