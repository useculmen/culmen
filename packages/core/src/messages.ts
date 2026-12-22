import * as groups from "./messages/all.ts";
import {
  translateGroup,
  type PluralMessage,
  type TranslateGroup,
  type ValuesOf,
} from "./translate.ts";

type Groups = typeof groups;

type Merged<U> = (U extends unknown ? (group: U) => void : never) extends (group: infer I) => void
  ? I
  : never;

type Catalog = Merged<Groups[keyof Groups]>;

export type MessageKey = keyof Catalog;

export type Messages = {
  [K in MessageKey]: Catalog[K] extends string ? string : PluralMessage;
};

export type MessageArguments<K extends MessageKey> = ValuesOf<Catalog[K]>;

export type MessageValues<K extends MessageKey> = Exclude<MessageArguments<K>[0], undefined>;

export type Translate = TranslateGroup<Catalog>;

export const messages = Object.assign({}, ...Object.values(groups)) as Catalog;

export const createTranslator = (locale?: string, overrides: Partial<Messages> = {}): Translate =>
  translateGroup(messages, locale, overrides);

export const translate: Translate = createTranslator();
