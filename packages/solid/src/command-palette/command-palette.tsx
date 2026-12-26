import {
  changingTools,
  checkCalls,
  commandPaletteMessages,
  createChange,
  type ChangeDetails,
  type ToolCall,
  countPaletteCommands,
  paletteCommands,
  paletteFilter,
  takePaletteRows,
  type CommandPaletteData,
  type PaletteCommand,
  type PaletteEntry,
  type PaletteRow,
  type WantedActions,
} from "@culmen/core";
import type { AgentTool, ToolResult } from "@culmen/core/engines/bridge";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  merge,
  omit,
  onCleanup,
  Show,
  untrack,
  type ComponentProps,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { Dialog, DialogContent } from "@ui-sdk/solid/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
  CommandStatus,
  type CommandData,
} from "@ui-sdk/solid/command";
import { useAsyncOptions } from "@ui-sdk/solid/async-options";
import { useShortcut } from "@ui-sdk/solid/shortcuts";
import { searchIcon, generateIcon } from "@culmen/icons";
import { Highlight } from "../highlight/highlight.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";
import { attributed, changeFrom, createTextRestore } from "../change.ts";

export type {
  CommandPaletteData,
  CommandPaletteGroup,
  CommandPaletteItem,
  CommandPaletteSeparator,
} from "@culmen/core";

export interface CommandPaletteModel {
  tools: () => readonly AgentTool[];
  choose: (
    words: string,
    context: { tools: readonly AgentTool[]; signal: AbortSignal },
  ) => Promise<readonly ToolCall[]>;
  onResults?: (results: readonly ToolResult[]) => void;
}

export interface CommandPaletteProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children" | "aria-label"
> {
  class?: string;
  items: CommandPaletteData;
  search?: (query: string, context: { signal: AbortSignal }) => Promise<CommandPaletteData>;
  model?: CommandPaletteModel;
  onAction?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string, details: ChangeDetails) => void;
  pages?: string[];
  defaultPages?: string[];
  onPagesChange?: (pages: string[], details: ChangeDetails) => void;
  shortcut?: string;
  inline?: boolean;
  label?: string;
  placeholder?: string;
  empty?: JSX.Element;
  finalFocus?: () => HTMLElement | null | undefined;
}

const step = 50;

const readingTime = 500;

interface Asked {
  words: string;
  status: "loading" | "unknown" | "error" | "found";
  wanted?: WantedActions;
  at: number;
}

function PaletteItem(props: { command: PaletteCommand; index: number | undefined; query: string }) {
  return (
    <CommandItem
      class="culmen-command-palette__item"
      value={props.command.value}
      label={props.command.item.label}
      keywords={props.command.item.keywords ?? []}
      disabled={props.command.item.disabled ?? false}
      {...(props.index === undefined ? {} : { index: props.index })}
      {...(props.command.item.shortcut === undefined
        ? {}
        : { shortcut: props.command.item.shortcut })}
      {...(props.command.item.items === undefined ? {} : { page: props.command.value })}
      data-page={props.command.item.items === undefined ? undefined : ""}
    >
      <Show when={props.command.item.icon}>
        {(icon) => <Icon icon={icon()} class="culmen-command-palette__icon" decorative />}
      </Show>
      <Show when={props.query !== "" && !props.command.isPlain} fallback={props.command.item.label}>
        <Highlight text={props.command.item.label} query={props.query} />
      </Show>
      <Show when={props.command.item.shortcut}>
        <CommandShortcut class="culmen-command-palette__shortcut" />
      </Show>
    </CommandItem>
  );
}

function Rows(props: { rows: readonly PaletteRow[]; partial: boolean; query: string }) {
  return (
    <For each={props.rows} keyed={(row) => row.key}>
      {(current) => {
        const row = () => current();
        const item = () => row() as Extract<PaletteRow, { type: "item" }>;
        const group = () => row() as Extract<PaletteRow, { type: "group" }>;
        const { type } = untrack(row);
        if (type === "separator")
          return <CommandSeparator class="culmen-command-palette__separator" />;
        if (type === "group")
          return (
            <CommandGroup
              class="culmen-command-palette__group"
              aria-label={group().heading ? undefined : group().label}
            >
              <Show when={group().heading}>
                <CommandGroupLabel class="culmen-command-palette__group-label">
                  {group().label}
                </CommandGroupLabel>
              </Show>
              <Rows rows={group().rows} partial={props.partial} query={props.query} />
            </CommandGroup>
          );
        return (
          <PaletteItem
            command={item().command}
            index={props.partial ? item().index : undefined}
            query={props.query}
          />
        );
      }}
    </For>
  );
}

export function CommandPalette(props: CommandPaletteProps) {
  const { t } = useMessages(commandPaletteMessages);
  const merged = merge({} as const, props);
  const [shown, setShown] = createSignal(merged.defaultOpen ?? false);
  const [limit, setLimit] = createSignal(step);
  const [text, setText] = createSignal(merged.defaultQuery ?? "");
  const [depth, setDepth] = createSignal(merged.defaultPages?.length ?? 0);
  const open = () => merged.open ?? shown();
  const [content, setContent] = createSignal<HTMLElement>();
  const change = (next: boolean, details: ChangeDetails) => {
    merged.onOpenChange?.(next, details);
    if (details.canceled) return;
    setShown(next);
    setLimit(step);
    if (next) return;
    setText(merged.defaultQuery ?? "");
    setDepth(merged.defaultPages?.length ?? 0);
  };
  const found = useAsyncOptions(
    async (wanted: string, context: { signal: AbortSignal }) => [
      ...((await merged.search?.(wanted, context)) ?? []),
    ],
    { minLength: 1 },
  );
  const query = () => merged.query ?? text();
  const atTop = () => (merged.pages?.length ?? depth()) === 0;
  const searching = () => merged.search !== undefined && atTop() && query().trim() !== "";
  const settled = createMemo<Pick<typeof found, "query" | "items" | "status">>((before) => {
    const { query: wanted, items, status: now } = found;
    return before && now === "loading" && wanted !== before.query
      ? before
      : { query: wanted, items, status: now };
  });
  const status = () => {
    if (!searching()) return "idle";
    return settled().query === query() ? settled().status : "loading";
  };
  createEffect(
    () => (merged.search !== undefined && open() ? (atTop() ? query() : "") : undefined),
    (wanted, before) => {
      if (wanted === undefined) return;
      found.setQuery(wanted);
      if (before === undefined) found.reload();
    },
  );
  const commands = createMemo(() =>
    paletteCommands(merged.items, searching() && status() !== "error" ? settled().items : []),
  );
  const [asked, setAsked] = createSignal<Asked>();
  let asking: AbortController | undefined;
  const words = () => (merged.model !== undefined && atTop() ? query().trim() : "");
  const answer = () => (asked()?.words === words() ? asked() : undefined);
  const stopAsking = () => {
    asking?.abort();
    asking = undefined;
  };
  const ask = async (model: CommandPaletteModel, wantedWords: string) => {
    stopAsking();
    const { signal } = (asking = new AbortController());
    const settle = (next: Omit<Asked, "words" | "at">) => {
      if (!signal.aborted) setAsked({ ...next, words: wantedWords, at: performance.now() });
    };
    settle({ status: "loading" });
    try {
      const tools = changingTools(model.tools());
      const wanted = checkCalls(tools, await model.choose(wantedWords, { tools, signal }));
      const isFit = wanted.text !== "" && wanted.problems.length === 0;
      settle(isFit ? { status: "found", wanted } : { status: "unknown" });
    } catch {
      settle({ status: "error" });
    }
  };
  createEffect(
    () => (open() ? words() : ""),
    (_, before) => {
      if (before === undefined) return;
      stopAsking();
      setAsked(undefined);
    },
  );
  onCleanup(stopAsking);
  const entries = createMemo((): PaletteEntry[] => {
    if (words() === "") return commands().entries;
    const { askKey: value } = commands();
    const label = answer()?.wanted?.text ?? t("commandPalette.ask", { words: words() });
    return [
      ...commands().entries,
      { value, label, item: { value, label, icon: generateIcon }, isPlain: true },
    ];
  });
  const pressAsk = (event: Event | undefined) => {
    const model = merged.model!;
    const { status: state, wanted, at = 0 } = answer() ?? {};
    if (state === "loading") return false;
    if (!wanted) {
      void ask(model, words());
      return false;
    }
    const isSamePress =
      (event instanceof KeyboardEvent && event.repeat) ||
      (event instanceof MouseEvent && event.detail > 1);
    const isUnread = (event?.timeStamp ?? performance.now()) - at < readingTime;
    if (isSamePress || isUnread) return false;
    setTimeout(async () => {
      const results = await wanted.run();
      model.onResults?.(results);
    });
    return true;
  };
  const publicValue = (key: string) => commands().valueOf(key);
  const changePages = (keys: string[], details: ChangeDetails) => {
    merged.onPagesChange?.(keys.map(publicValue), details);
    if (!details.canceled) setDepth(keys.length);
  };
  const answerText = () => {
    const { status: state, wanted } = answer()!;
    if (state === "found")
      return (
        <>
          <span class="culmen-command-palette__chosen">{wanted!.text}. </span>
          {t("commandPalette.found")}
        </>
      );
    if (state === "loading") return t("commandPalette.asking");
    return t(state === "unknown" ? "commandPalette.unknown" : "commandPalette.error");
  };
  const restore = createTextRestore();
  let input!: HTMLInputElement;
  const changeQuery = (next: string, details: ChangeDetails) => {
    attributed(merged.onQueryChange)(next, details);
    if (details.canceled && details.reason === "input-change")
      restore.restore(input, merged.query ?? "");
    restore.forget();
    if (!details.canceled) setText(next);
  };
  const commandState = () => ({
    ...(merged.query === undefined ? {} : { query: merged.query }),
    ...(merged.defaultQuery === undefined ? {} : { defaultQuery: merged.defaultQuery }),
    onQueryChange: changeQuery,
    ...(merged.search === undefined && merged.model === undefined
      ? {}
      : {
          status: answer()?.status === "loading" ? "loading" : status(),
          filter: (item: { value: string; label: string; keywords?: string[] }, wanted: string) =>
            paletteFilter(commands(), status() === "idle")(item, wanted),
        }),
    ...(merged.pages === undefined ? {} : { pages: merged.pages }),
    ...(merged.defaultPages === undefined ? {} : { defaultPages: merged.defaultPages }),
    onPagesChange: attributed(changePages),
  });
  useShortcut(
    () => merged.shortcut,
    (event) => change(!open(), changeFrom("shortcut", event)),
    () => {
      const layer = open() ? content() : undefined;
      return layer ? { layer } : {};
    },
  );
  const rest = omit(
    merged,
    "class",
    "items",
    "search",
    "model",
    "onAction",
    "open",
    "defaultOpen",
    "onOpenChange",
    "query",
    "defaultQuery",
    "onQueryChange",
    "pages",
    "defaultPages",
    "onPagesChange",
    "shortcut",
    "inline",
    "label",
    "placeholder",
    "empty",
    "finalFocus",
  );
  return (
    <Dialog open={open()} onOpenChange={attributed(change)} modal={!merged.inline}>
      <DialogContent
        {...(rest as ComponentProps<typeof DialogContent>)}
        ref={[setContent, merged.ref]}
        class={["culmen-command-palette", merged.class]}
        aria-label={merged.label ?? t("commandPalette.label")}
        inline={merged.inline ?? false}
        {...(merged.finalFocus === undefined ? {} : { finalFocus: merged.finalFocus })}
      >
        <Command
          {...commandState()}
          class="culmen-command-palette__command"
          items={entries() as CommandData}
          onValueChange={(_value, { index }) => {
            if (index > limit() - step / 2) setLimit(index + step);
          }}
          onAction={(value: string, { source, event }) => {
            if (value === commands().askKey) {
              if (!pressAsk(event)) return;
            } else merged.onAction?.(publicValue(value));
            change(false, createChange("item-press", { source, event }));
          }}
        >
          <div class="culmen-command-palette__search">
            <Icon icon={searchIcon} class="culmen-command-palette__icon" decorative />
            <CommandInput
              ref={(element: HTMLInputElement) => {
                input = element;
              }}
              onBeforeInput={() => restore.remember(input)}
              class="culmen-command-palette__input"
              aria-label={merged.label ?? t("commandPalette.label")}
              placeholder={merged.placeholder ?? t("commandPalette.placeholder")}
            />
          </div>
          <CommandList
            class="culmen-command-palette__list"
            onScroll={(event) => {
              const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
              const full =
                event.currentTarget.querySelectorAll('[role="option"]').length >= limit();
              if (full && scrollHeight - scrollTop < 2 * clientHeight)
                setLimit((count) => count + step);
            }}
          >
            {(state) => {
              const items = () => state.items as PaletteEntry[];
              return (
                <Rows
                  rows={takePaletteRows(items(), limit())}
                  partial={countPaletteCommands(items()) > limit()}
                  query={query().trim()}
                />
              );
            }}
          </CommandList>
          <CommandEmpty class="culmen-command-palette__empty">
            {(state) =>
              state.empty && status() === "idle"
                ? (merged.empty ?? t("commandPalette.empty"))
                : null
            }
          </CommandEmpty>
          <Show when={merged.search ?? merged.model}>
            <CommandStatus
              class="culmen-command-palette__status"
              ref={createSpeaker(() => ({ level: "quiet", lasting: true }))}
            >
              {(state) =>
                answer()
                  ? answerText()
                  : state.status === "loading"
                    ? t("commandPalette.loading")
                    : state.status === "error"
                      ? t("commandPalette.error")
                      : null
              }
            </CommandStatus>
          </Show>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
