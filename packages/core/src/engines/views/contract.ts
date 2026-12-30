import type { A2uiComponent } from "../../adapters/a2ui-messages.ts";
import type { A2uiValue } from "../../adapters/a2ui.ts";

export const viewFormat = "culmen-view";

export type ViewComponents = Readonly<Record<string, A2uiComponent>>;

export interface ViewVersion {
  readonly version: number;
  readonly prompt: string;
  readonly at: string;
  readonly catalogId: string;
  readonly sources: readonly string[];
  readonly components: ViewComponents;
}

export interface SavedView {
  readonly format: typeof viewFormat;
  readonly level: number;
  readonly id: string;
  readonly title: string;
  readonly values: A2uiValue;
  readonly versions: readonly [ViewVersion, ...ViewVersion[]];
}

export interface ViewCatalog {
  readonly slots?: Readonly<Record<string, readonly string[]>>;
  readonly components: Readonly<Record<string, unknown>>;
}

export type ViewData = Readonly<Record<string, A2uiValue | undefined>>;
