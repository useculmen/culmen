import {
  formatDate,
  formatList,
  formatNumber,
  type DateStyle,
  type FormatDateOptions,
  type NumberStyle,
} from "@culmen/core";
import { useMessages } from "./locale.tsx";

export interface Format {
  date: (value: string | number | Date, style: DateStyle, options?: FormatDateOptions) => string;
  number: (value: number, style?: NumberStyle) => string;
  list: (items: readonly string[]) => string;
}

export function useFormat(): Format {
  const { locale } = useMessages({});
  return {
    date: (value, style, options) => formatDate(value, style, { locale: locale(), ...options }),
    number: (value, style) => formatNumber(value, style, locale()),
    list: (items) => formatList(items, locale()),
  };
}
