export interface PromptSuggestion {
  value: string;
  label: string;
  description?: string;
}

export interface PromptTrigger {
  char: "/" | "@";
  start: number;
  query: string;
}

export const findPromptTrigger = (text: string, caret: number): PromptTrigger | null => {
  const match = /(^|\s)([/@])([^\s/@]*)$/.exec(text.slice(0, caret));
  if (!match) return null;
  const char = match[2] as "/" | "@";
  const start = match.index + match[1]!.length;
  if (char === "/" && text.slice(0, start).trim() !== "") return null;
  return { char, start, query: match[3]! };
};

export const filterPromptSuggestions = (
  suggestions: readonly PromptSuggestion[],
  query: string,
): PromptSuggestion[] => {
  const needle = query.toLowerCase();
  return suggestions.filter(
    (suggestion) =>
      suggestion.value.toLowerCase().startsWith(needle) ||
      suggestion.label
        .toLowerCase()
        .split(/\s+/)
        .some((word) => word.startsWith(needle)),
  );
};

export const insertPromptSuggestion = (
  text: string,
  caret: number,
  trigger: PromptTrigger,
  value: string,
): { text: string; caret: number } => {
  const inserted = `${trigger.char}${value} `;
  const after = text.slice(caret).replace(/^\S*\s?/, "");
  return {
    text: text.slice(0, trigger.start) + inserted + after,
    caret: trigger.start + inserted.length,
  };
};
