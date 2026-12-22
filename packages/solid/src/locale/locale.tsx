import { createContext, createMemo, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  messages as english,
  translateGroup,
  type MessageGroup,
  type Messages,
  type Translate,
  type TranslateGroup,
} from "@culmen/core";

interface LocaleValue {
  locale: () => string | undefined;
  messages: () => Partial<Messages>;
}

const Locale = createContext<LocaleValue>({ locale: () => undefined, messages: () => ({}) });

export interface LocaleProviderProps {
  locale?: string;
  messages?: Partial<Messages>;
  children: JSX.Element;
}

export function LocaleProvider(props: LocaleProviderProps) {
  const outer = useContext(Locale);
  const messages = createMemo(() => ({ ...outer.messages(), ...props.messages }));
  return (
    <Locale value={{ locale: () => props.locale ?? outer.locale(), messages }}>
      {props.children}
    </Locale>
  );
}

export interface LocaleState {
  locale: () => string | undefined;
  t: Translate;
}

export function useMessages<const G extends MessageGroup>(
  group: G,
): { locale: () => string | undefined; t: TranslateGroup<G> } {
  const value = useContext(Locale);
  return {
    locale: value.locale,
    t: (key, ...values) => translateGroup(group, value.locale(), value.messages())(key, ...values),
  };
}

export const useLocale = (): LocaleState => useMessages(english);
