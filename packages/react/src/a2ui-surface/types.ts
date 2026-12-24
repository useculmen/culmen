import type { ChangeDetails } from "@culmen/core";
import type {
  A2uiCatalogLogic,
  A2uiMediaKind,
  A2uiMediaPolicy,
  A2uiNode,
  A2uiSurface,
  A2uiValue,
} from "@culmen/core/adapters/a2ui";
import type { A2uiRendererMessage } from "@culmen/core/adapters/a2ui-messages";
import type { ComponentPropsWithRef, ReactNode, SyntheticEvent } from "react";

export interface A2uiRendererProps {
  node: A2uiNode;
  child: ReactNode;
  children: ReactNode;
  slot: (name: string) => ReactNode;
  errors: readonly string[];
  setValue: (prop: string, value: A2uiValue, details: ChangeDetails) => void;
  dispatch: (event?: Event | SyntheticEvent) => void;
  media: (url: unknown, kind: A2uiMediaKind) => string | undefined;
}

export type A2uiRenderer = (props: A2uiRendererProps) => ReactNode;

export interface A2uiCatalog extends A2uiCatalogLogic {
  readonly components: Readonly<Record<string, A2uiRenderer>>;
}

export type A2uiCatalogs = Readonly<Record<string, A2uiCatalog>>;

export interface SurfaceProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  surface: A2uiSurface;
  catalogs: A2uiCatalogs;
  onDataChange?: ((path: string, value: A2uiValue, details: ChangeDetails) => void) | undefined;
  onMessage?: ((message: A2uiRendererMessage, details: ChangeDetails) => void) | undefined;
  agentFunctions?: boolean | undefined;
  media?: A2uiMediaPolicy | undefined;
  streaming?: boolean | undefined;
}

export interface A2uiSurfaceProps extends Omit<SurfaceProps, "catalogs"> {
  catalogs?: A2uiCatalogs | undefined;
}
