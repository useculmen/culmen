import { createSignal, For, merge, Show } from "solid-js";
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
  CommandPage,
  CommandSeparator,
  CommandShortcut,
} from "@ui-sdk/solid/command";
import { useShortcut } from "@ui-sdk/solid/shortcuts";
import type { IconName } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { useLocale } from "../locale/locale.tsx";

export interface CommandPaletteItem {
  value: string;
  label: string;
  keywords?: string[];
  shortcut?: string;
  icon?: IconName;
  disabled?: boolean;
  items?: CommandPaletteData;
}

export interface CommandPaletteGroup {
  type: "group";
  label: string;
  items: CommandPaletteData;
}

export interface CommandPaletteSeparator {
  type: "separator";
}

export type CommandPaletteData = readonly (
  | string
  | CommandPaletteItem
  | CommandPaletteGroup
  | CommandPaletteSeparator
)[];

export interface CommandPaletteProps {
  class?: string;
  items: CommandPaletteData;
  onAction?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  pages?: string[];
  defaultPages?: string[];
  onPagesChange?: (pages: string[]) => void;
  shortcut?: string;
  inline?: boolean;
  label?: string;
  placeholder?: string;
  emptyMessage?: JSX.Element;
}

const pages = (items: CommandPaletteData): CommandPaletteItem[] =>
  items.flatMap((entry) => {
    if (typeof entry === "string" || "type" in entry) {
      return typeof entry !== "string" && entry.type === "group" ? pages(entry.items) : [];
    }
    return entry.items === undefined ? [] : [entry, ...pages(entry.items)];
  });

function Entries(props: { items: CommandPaletteData }) {
  return (
    <For each={props.items}>
      {(entry) => {
        if (typeof entry === "string") entry = { value: entry, label: entry };
        if ("type" in entry) {
          if (entry.type === "separator")
            return <CommandSeparator class="culmen-command-palette__separator" />;
          return (
            <CommandGroup class="culmen-command-palette__group">
              <CommandGroupLabel class="culmen-command-palette__group-label">
                {entry.label}
              </CommandGroupLabel>
              <Entries items={entry.items} />
            </CommandGroup>
          );
        }
        const item = entry;
        return (
          <CommandItem
            class="culmen-command-palette__item"
            value={item.value}
            label={item.label}
            keywords={item.keywords ?? []}
            disabled={item.disabled ?? false}
            {...(item.shortcut === undefined ? {} : { shortcut: item.shortcut })}
            {...(item.items === undefined ? {} : { page: item.value })}
            data-page={item.items === undefined ? undefined : ""}
          >
            <Show when={item.icon}>
              {(name) => <Icon name={name()} class="culmen-command-palette__icon" decorative />}
            </Show>
            {item.label}
            <Show when={item.shortcut}>
              <CommandShortcut class="culmen-command-palette__shortcut" />
            </Show>
          </CommandItem>
        );
      }}
    </For>
  );
}

export function CommandPalette(props: CommandPaletteProps) {
  const { t } = useLocale();
  const merged = merge({} as const, props);
  const [shown, setShown] = createSignal(merged.defaultOpen ?? false);
  const open = () => merged.open ?? shown();
  const change = (next: boolean) => {
    setShown(next);
    merged.onOpenChange?.(next);
  };
  const commandState = () => ({
    ...(merged.query === undefined ? {} : { query: merged.query }),
    ...(merged.defaultQuery === undefined ? {} : { defaultQuery: merged.defaultQuery }),
    ...(merged.onQueryChange === undefined ? {} : { onQueryChange: merged.onQueryChange }),
    ...(merged.pages === undefined ? {} : { pages: merged.pages }),
    ...(merged.defaultPages === undefined ? {} : { defaultPages: merged.defaultPages }),
    ...(merged.onPagesChange === undefined ? {} : { onPagesChange: merged.onPagesChange }),
  });
  useShortcut(
    () => merged.shortcut,
    () => change(!open()),
  );
  return (
    <Dialog open={open()} onOpenChange={change} modal={!merged.inline}>
      <DialogContent
        class={["culmen-command-palette", merged.class]}
        aria-label={merged.label ?? t("commandPalette.label")}
        inline={merged.inline ?? false}
      >
        <Command
          {...commandState()}
          class="culmen-command-palette__command"
          onAction={(value: string) => {
            merged.onAction?.(value);
            change(false);
          }}
        >
          <div class="culmen-command-palette__search">
            <Icon name="search" class="culmen-command-palette__icon" decorative />
            <CommandInput
              class="culmen-command-palette__input"
              aria-label={merged.label ?? t("commandPalette.label")}
              placeholder={merged.placeholder ?? t("commandPalette.placeholder")}
            />
          </div>
          <CommandList class="culmen-command-palette__list">
            <CommandPage>
              <Entries items={merged.items} />
            </CommandPage>
            <For each={pages(merged.items)}>
              {(page) => (
                <CommandPage value={page.value}>
                  <Entries items={page.items!} />
                </CommandPage>
              )}
            </For>
          </CommandList>
          <CommandEmpty class="culmen-command-palette__empty">
            {merged.emptyMessage ?? t("commandPalette.empty")}
          </CommandEmpty>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
