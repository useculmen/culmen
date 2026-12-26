import type { TriggerMenuController, TriggerMenuSelectDetails } from "@ui-sdk/core/trigger-menu";
import { keepEqual } from "../../keep-equal.ts";
import { matchesPromptOption, type PromptOption, type PromptTemplate } from "../../prompt.ts";
import type { PromptOptionSource, PromptTemplateSource } from "./types.ts";

export const shownOptions = 8;

const searchDelay = 150;

const templateKey = "template:";

export interface PromptOptionGroup {
  type: "group";
  label: string;
  items: PromptOption[];
}

export type PromptListEntry = PromptOption | PromptOptionGroup;

export const promptEntryKey = (entry: PromptListEntry): string =>
  "type" in entry ? "group" : `option:${entry.value}`;

export type FillTemplate = (
  template: PromptTemplate,
  details: Pick<TriggerMenuSelectDetails, "insert" | "match">,
) => void;

export interface PromptListSources {
  mentions?: PromptOptionSource | undefined;
  commands?: PromptOptionSource | undefined;
  templates?: PromptTemplateSource | undefined;
}

export interface PromptListState {
  entries: readonly PromptListEntry[];
  isLoading: boolean;
}

export interface PromptListOptions {
  menu: Pick<TriggerMenuController, "getMatch">;
  sources: () => PromptListSources & { templatesLabel: string };
  fill: FillTemplate;
  onChange: (state: PromptListState) => void;
}

export interface PromptList {
  offers: (trigger: string, value: string, query: string) => boolean;
  follow: () => void;
  onOpenChange: (open: boolean, details: { cancel: () => void }) => void;
  select: (value: string, details: Pick<TriggerMenuSelectDetails, "insert" | "match">) => void;
  dispose: () => void;
}

export const hasPromptList = (
  trigger: string | null,
  { mentions, commands, templates }: PromptListSources,
): boolean =>
  trigger === "@"
    ? typeof mentions === "function"
    : trigger === "/" && (templates !== undefined || typeof commands === "function");

type Source<Option> =
  | readonly Option[]
  | ((query: string, signal: AbortSignal) => Promise<readonly Option[]>);

const createSearch = <Option extends PromptOption>(
  source: () => Source<Option> | undefined,
  onFound: () => void,
) => {
  let found: { query: string; options: readonly Option[] } | undefined;
  let loading: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(timer);
    loading?.abort();
    loading = undefined;
  };
  const load = async (query: string, { signal }: AbortController) => {
    const now = source();
    let options: readonly Option[] = [];
    try {
      if (typeof now === "function") options = await now(query, signal);
    } catch {}
    if (signal.aborted) return;
    loading = undefined;
    found = { query, options };
    onFound();
  };
  return {
    stop,
    isLoading: () => loading !== undefined,
    offered: (query: string): readonly Option[] => {
      const now = source() ?? [];
      const options = typeof now === "function" ? (found?.options ?? []) : now;
      const isAnswer = typeof now === "function" && found?.query === query;
      return options
        .filter((option) => isAnswer || matchesPromptOption(option, query))
        .slice(0, shownOptions);
    },
    ask: (query: string, isNew: boolean) => {
      stop();
      if (isNew) found = undefined;
      if (typeof source() !== "function") return;
      const asked = new AbortController();
      loading = asked;
      timer = setTimeout(() => void load(query, asked), searchDelay);
    },
  };
};

export const createPromptList = ({
  menu,
  sources,
  fill,
  onChange,
}: PromptListOptions): PromptList => {
  let asked: { trigger: string; query: string } | undefined;
  let state: PromptListState = { entries: [], isLoading: false };

  const show = (next: PromptListState) => {
    const kept = keepEqual(state, next);
    if (kept === state) return;
    state = kept;
    onChange(state);
  };

  const refresh = () => {
    if (!asked) return;
    const entries = entriesFor(asked.trigger, asked.query);
    const isLoading =
      entries.length === 0 && searchesFor(asked.trigger).some((search) => search.isLoading());
    show({ entries, isLoading });
  };

  const mentions = createSearch(() => sources().mentions, refresh);
  const commands = createSearch(() => sources().commands, refresh);
  const templates = createSearch(() => sources().templates, refresh);
  const searchesFor = (trigger: string) => (trigger === "@" ? [mentions] : [commands, templates]);

  const entriesFor = (trigger: string, query: string): PromptListEntry[] => {
    if (trigger === "@") return [...mentions.offered(query)];
    const found = templates.offered(query).map(({ text: _text, value, ...template }) => ({
      ...template,
      value: `${templateKey}${value}`,
    }));
    if (found.length === 0) return [...commands.offered(query)];
    const { commands: hasCommands, templatesLabel: label } = sources();
    return hasCommands
      ? [...commands.offered(query), { type: "group", label, items: found }]
      : found;
  };

  const dispose = () => {
    asked = undefined;
    for (const search of [mentions, commands, templates]) search.stop();
  };

  const follow = () => {
    const match = menu.getMatch();
    if (!match || !hasPromptList(match.trigger, sources())) {
      dispose();
      return show({ entries: state.entries, isLoading: false });
    }
    const { trigger, query } = match;
    const isNew = asked?.trigger !== trigger;
    if (isNew || asked?.query !== query)
      for (const search of searchesFor(trigger)) search.ask(query, isNew);
    asked = { trigger, query };
    refresh();
  };

  return {
    offers: (trigger, value, query) =>
      entriesFor(trigger, query).some((entry) =>
        "type" in entry
          ? entry.items.some((option) => option.value === value)
          : entry.value === value,
      ),
    follow,
    onOpenChange: (open, details) => {
      follow();
      const isNeeded = state.entries.length > 0 || state.isLoading;
      if (asked && open !== isNeeded) details.cancel();
    },
    select: (value, details) => {
      if (details.match.trigger !== "/") return;
      const template = templates
        .offered(details.match.query)
        .find((option) => `${templateKey}${option.value}` === value);
      if (template) fill(template, details);
    },
    dispose,
  };
};
