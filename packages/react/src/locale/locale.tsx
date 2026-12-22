"use client";

import {
  messages as english,
  translateGroup,
  type MessageGroup,
  type Messages,
} from "@culmen/core";
import { createContext, useContext, useMemo } from "react";
import type { LocaleProviderProps, LocaleState } from "./types.ts";

interface LocaleValue {
  locale: string | undefined;
  messages: Partial<Messages>;
}

const Locale = createContext<LocaleValue>({ locale: undefined, messages: {} });

export function LocaleProvider({ locale, messages, children }: LocaleProviderProps) {
  const outer = useContext(Locale);
  const value = useMemo(
    () => ({ locale: locale ?? outer.locale, messages: { ...outer.messages, ...messages } }),
    [locale, messages, outer],
  );
  return <Locale value={value}>{children}</Locale>;
}

export function useMessages<const G extends MessageGroup>(group: G) {
  const { locale, messages } = useContext(Locale);
  return { locale, t: translateGroup(group, locale, messages) };
}

export const useLocale = (): LocaleState => useMessages(english);
