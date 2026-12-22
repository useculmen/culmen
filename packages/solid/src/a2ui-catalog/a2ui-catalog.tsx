import {
  createEffect,
  createProjection,
  createSignal,
  Errored,
  getOwner,
  onSettled,
  runWithOwner,
  Show,
  untrack,
  type Component,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { stateProps, type ChangeDetails, type ComponentSpec } from "@culmen/core";
import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import { culmenCatalogId } from "@culmen/core/adapters/a2ui-catalog";
import { a2uiBasicFunctions } from "@culmen/core/adapters/a2ui-functions";
import { a2uiProps } from "@culmen/core/adapters/a2ui-props";
import type { A2uiCatalog, A2uiCatalogs, A2uiRenderer } from "../a2ui-surface/a2ui-surface.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { culmenComponents } from "./components.ts";

function Failure(props: { error: unknown }) {
  createEffect(
    () => props.error,
    (error) => reportError(error),
  );
  return null;
}

export const createA2uiRenderer =
  (spec: ComponentSpec, Rendered: Component<Record<string, unknown>>): A2uiRenderer =>
  (host) => {
    const owner = getOwner();
    const slots = new Map<string, JSX.Element>();
    const slot = (path: string) => {
      if (!slots.has(path))
        slots.set(
          path,
          runWithOwner(owner, () => host.slot(path)),
        );
      return slots.get(path);
    };
    const given = createProjection<Record<string, unknown>>(
      () => a2uiProps(spec, { node: host.node, errors: host.errors, slot, media: host.media }),
      {},
    );
    const callbacks = {
      ...Object.fromEntries(
        Object.keys(spec.state ?? {}).map((name) => [
          stateProps(name).change,
          (value: A2uiValue, details: ChangeDetails) => host.setValue(name, value, details),
        ]),
      ),
      ...(spec.actions?.["press"] ? { onClick: (event: Event) => host.dispatch(event) } : {}),
    };
    return (
      <Errored fallback={(error) => <Failure error={error()} />}>
        <Rendered {...given} {...callbacks} />
      </Errored>
    );
  };

export const loadA2uiRenderer = (load: () => Promise<A2uiRenderer>): A2uiRenderer => {
  let loading: Promise<A2uiRenderer> | undefined;
  return (props) => {
    const [state, setState] = createSignal<{ view?: A2uiRenderer }>();
    onSettled(() => {
      loading ??= load();
      loading.then(
        (view) => setState({ view }),
        (error: unknown) => {
          loading = undefined;
          setState({});
          reportError(error);
        },
      );
    });
    return (
      <Show
        when={state()}
        fallback={<Skeleton class="culmen-a2ui-surface__pending" shape="text" />}
      >
        {(ready) => untrack(ready).view?.(props)}
      </Show>
    );
  };
};

const components = Object.fromEntries(
  Object.entries(culmenComponents).map(([name, { load }]): [string, A2uiRenderer] => [
    name,
    loadA2uiRenderer(async () => {
      const [spec, module] = await load();
      return createA2uiRenderer(
        spec.default,
        (module as Record<string, Component<Record<string, unknown>>>)[name]!,
      );
    }),
  ]),
);

export const culmenCatalog: A2uiCatalog = {
  functions: a2uiBasicFunctions,
  slots: Object.fromEntries(
    Object.entries(culmenComponents).map(([name, { slots = [] }]) => [name, slots]),
  ),
  components,
};

export const culmenCatalogs: A2uiCatalogs = { [culmenCatalogId]: culmenCatalog };
