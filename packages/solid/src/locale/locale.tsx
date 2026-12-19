import { createContext, createMemo, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import { formatMessage, messages as english, type Messages, type Translate } from "@culmen/core";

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

export function useLocale(): LocaleState {
  const value = useContext(Locale);
  return {
    locale: value.locale,
    t: (key, ...values) =>
      formatMessage(value.messages()[key] ?? english[key], values[0], value.locale()),
  };
}
