import { numberFormat, pluralRules } from "./intl-format.ts";

export type PluralMessage = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

export type Message = string | PluralMessage;

export type MessageGroup = Record<string, Message>;

type Template<M> = M extends string ? M : M[keyof M] & string;

type Placeholders<T extends string> = T extends `${string}{${infer Name}}${infer Rest}`
  ? Name | Placeholders<Rest>
  : never;

export type ValuesOf<M> = [Placeholders<Template<M>>] extends [never]
  ? []
  : [values: Record<Placeholders<Template<M>>, string | number>];

export type TranslateGroup<G extends MessageGroup> = <K extends keyof G & string>(
  key: K,
  ...values: ValuesOf<G[K]>
) => string;

export const formatMessage = (
  message: Message,
  values: Record<string, string | number> = {},
  locale?: string,
): string => {
  const template =
    typeof message === "string"
      ? message
      : (message[pluralRules(locale, {}).select(Number(values["count"]))] ?? message.other);
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = values[name];
    if (value === undefined) return placeholder;
    return typeof value === "number" ? numberFormat(locale, {}).format(value) : value;
  });
};

export const translateGroup =
  <const G extends MessageGroup>(
    group: G,
    locale?: string,
    overrides: Partial<MessageGroup> = {},
  ): TranslateGroup<G> =>
  (key, ...values) =>
    formatMessage(overrides[key] ?? group[key]!, values[0], locale);
