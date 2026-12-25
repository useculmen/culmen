"use client";

import { formatDate, formatList, formatNumber } from "@culmen/core";
import { useMessages } from "./locale.tsx";
import type { Format } from "./types.ts";

export function useFormat(): Format {
  const { locale } = useMessages({});
  return {
    date: (value, style, options) => formatDate(value, style, { locale, ...options }),
    number: (value, style) => formatNumber(value, style, locale),
    list: (items) => formatList(items, locale),
  };
}
