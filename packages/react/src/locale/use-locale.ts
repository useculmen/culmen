"use client";

import { messages } from "@culmen/core";
import { useMessages } from "./locale.tsx";
import type { LocaleState } from "./types.ts";

export const useLocale = (): LocaleState => useMessages(messages);
