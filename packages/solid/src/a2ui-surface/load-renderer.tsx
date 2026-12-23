import { createSignal, onSettled, Show, untrack } from "solid-js";
import { a2uiSurfaceMessages } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import type { A2uiRenderer } from "./surface.tsx";

export const loadA2uiRenderer = (load: () => Promise<A2uiRenderer>): A2uiRenderer => {
  let loading: Promise<A2uiRenderer> | undefined;
  return (props) => {
    const { t } = useMessages(a2uiSurfaceMessages);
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
        {(ready) => {
          const { view } = untrack(ready);
          if (view) return view(props);
          return <p class="culmen-a2ui-surface__error">{t("a2uiSurface.partFailed")}</p>;
        }}
      </Show>
    );
  };
};
