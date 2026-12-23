import { messages, type Translate } from "@culmen/core";
import { useMessages } from "./locale.tsx";

export interface LocaleState {
  locale: () => string | undefined;
  t: Translate;
}

export const useLocale = (): LocaleState => useMessages(messages);
