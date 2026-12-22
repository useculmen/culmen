import {
  createEffect,
  createMemo,
  createProjection,
  createSignal,
  Errored,
  mapArray,
  merge,
  onSettled,
  Show,
  untrack,
  type Component,
} from "solid-js";
import { stateProps, type ChangeDetails, type ComponentSpec, type DataSpec } from "@culmen/core";
import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import { culmenCatalogId } from "@culmen/core/adapters/a2ui-catalog";
import { a2uiBasicFunctions } from "@culmen/core/adapters/a2ui-functions";
import { a2uiProps, a2uiSlots } from "@culmen/core/adapters/a2ui-props";
import type {
  A2uiCatalog,
  A2uiCatalogs,
  A2uiRenderer,
  A2uiRendererProps,
} from "../a2ui-surface/a2ui-surface.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { culmenComponents } from "./components.ts";

function Failure(props: { error: unknown }) {
  createEffect(
    () => props.error,
    (error) => reportError(error),
  );
  return null;
}

type Fields = Record<string, unknown>;

const withSlots = (
  fields: () => Fields,
  specs: Readonly<Record<string, DataSpec>>,
  prefix: string,
  host: A2uiRendererProps,
): Fields => {
  const slots: Fields = {};
  for (const [name, spec] of Object.entries(specs)) {
    const path = `${prefix}${name}`;
    if (spec.type === "component" || spec.type === "components") {
      const filled = createMemo(() => Object.hasOwn(host.node.slots, path));
      Object.defineProperty(slots, name, {
        enumerable: true,
        get: () => (filled() ? host.slot(path) : undefined),
      });
    } else if (
      spec.type === "list" &&
      typeof spec.of === "object" &&
      a2uiSlots({ data: spec.of }).length > 0
    ) {
      const { of } = spec;
      const withItemSlots = (item: () => Fields, position: number) =>
        withSlots(item, of, `${path}/${position}/`, host);
      const items = mapArray(() => fields()[name] as Fields[] | undefined, withItemSlots, {
        keyed: false,
      });
      Object.defineProperty(slots, name, { enumerable: true, get: items });
    }
  }
  return merge(fields, slots);
};

export const createA2uiRenderer =
  (spec: ComponentSpec, Rendered: Component<Record<string, unknown>>): A2uiRenderer =>
  (host) => {
    const read = createMemo((): { fields: Fields } | { refused: RangeError } => {
      try {
        const fields = a2uiProps(spec, {
          node: host.node,
          errors: host.errors,
          slot: () => undefined,
          media: host.media,
        });
        return { fields };
      } catch (error) {
        if (error instanceof RangeError) return { refused: error };
        throw error;
      }
    });
    const refused = () => {
      const result = read();
      return "refused" in result ? result.refused : undefined;
    };
    const given = createProjection<Fields>((shown) => {
      const result = read();
      return "fields" in result ? result.fields : shown;
    }, {});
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
      <Show when={!refused()} fallback={<Failure error={refused()} />}>
        <Errored fallback={(error) => <Failure error={error()} />}>
          <Rendered {...withSlots(() => given, spec.data ?? {}, "", host)} {...callbacks} />
        </Errored>
      </Show>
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
