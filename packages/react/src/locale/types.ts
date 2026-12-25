import type { DateStyle, FormatDateOptions, NumberStyle, Messages, Translate } from "@culmen/core";
import type { ReactNode } from "react";

export interface LocaleProviderProps {
  locale?: string;
  messages?: Partial<Messages>;
  children: ReactNode;
}

export interface LocaleState {
  locale: string | undefined;
  t: Translate;
}

export interface Format {
  date: (value: string | number | Date, style: DateStyle, options?: FormatDateOptions) => string;
  number: (value: number, style?: NumberStyle) => string;
  list: (items: readonly string[]) => string;
}
