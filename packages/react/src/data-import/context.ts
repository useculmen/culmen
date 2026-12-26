import { keepEqual } from "@culmen/core";
import {
  createImportSession,
  createImportSpeech,
  type ImportField,
  type ImportLimits,
  type ImportSession,
  type ImportSessionOptions,
  type ImportState,
  type ImportTranslate,
} from "@culmen/core/engines/import";
import { createContext, useContext, useState, useSyncExternalStore } from "react";

export type RereadControl = "sheet" | "separator" | "encoding";

export interface ImportView {
  session: ImportSession;
  fields: readonly ImportField[];
  limits: ImportLimits | undefined;
  t: ImportTranslate;
  locale: string | undefined;
  isDisabled: boolean;
  hasTable: boolean;
  hasList: boolean;
  returnTo: (control: RereadControl) => void;
}

const View = createContext<ImportView | undefined>(undefined);

export const ViewProvider = View;

export const useImport = () => useContext(View)!;

export function useImportPart<T>(session: ImportSession, pick: (state: ImportState) => T): T {
  const [read] = useState(() => {
    let last: T | undefined;
    return () => {
      last = keepEqual(last, pick(session.read()));
      return last;
    };
  });
  return useSyncExternalStore(session.subscribe, read, read);
}

const fallback = (root: HTMLElement | null) =>
  root?.querySelector<HTMLElement>(".culmen-data-import__missing button") ??
  root?.querySelector<HTMLElement>(".culmen-data-import__step-title") ??
  null;

export const createOwnImport = (first: ImportSessionOptions) => {
  let given = first;
  let root: HTMLElement | null = null;
  const session = createImportSession(() => given) as ImportSession;
  return {
    session,
    speak: createImportSpeech(),
    hasTable: first.table !== undefined,
    give: (next: ImportSessionOptions) => {
      given = next;
    },
    follow: (next: Partial<ImportSessionOptions>) => {
      given = { ...given, ...next };
      session.follow();
    },
    attach: (element: HTMLElement | null) => {
      root = element;
    },
    target: {
      get current() {
        return fallback(root);
      },
    },
  };
};
