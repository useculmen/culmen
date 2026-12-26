import { createContext, useContext, type Accessor } from "solid-js";
import type {
  ImportField,
  ImportLimits,
  ImportSession,
  ImportState,
  ImportTranslate,
} from "@culmen/core/engines/import";

export interface ImportView {
  session: ImportSession;
  state: Accessor<ImportState>;
  fields: () => readonly ImportField[];
  limits: () => ImportLimits | undefined;
  t: ImportTranslate;
  locale: () => string | undefined;
  isDisabled: () => boolean;
  hasTable: () => boolean;
  hasList: () => boolean;
}

export const View = createContext<ImportView>();

export const useImport = () => useContext(View);
