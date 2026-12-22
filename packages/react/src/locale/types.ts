import type { Messages } from "@culmen/core";
import type { ReactNode } from "react";

export interface LocaleProviderProps {
  locale?: string;
  messages?: Partial<Messages>;
  children: ReactNode;
}
