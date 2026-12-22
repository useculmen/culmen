import type { Messages, Translate } from "@culmen/core";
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
