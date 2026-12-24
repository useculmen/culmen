import { createSignal, untrack } from "solid-js";

type Load = () => Promise<unknown>;

export interface Loader<T extends Load> {
  loaded: () => Awaited<ReturnType<T>> | undefined;
  load: () => void;
}

export const createLoader = <T extends Load>(given: () => T | null | undefined): Loader<T> => {
  const [loaded, setLoaded] = createSignal<{ value: Awaited<ReturnType<T>> }>();
  let isLoading = false;
  return {
    loaded: () => loaded()?.value,
    load: () => {
      const start = untrack(given);
      if (isLoading || !start) return;
      isLoading = true;
      start().then(
        (value) => setLoaded({ value: value as Awaited<ReturnType<T>> }),
        () => {
          isLoading = false;
        },
      );
    },
  };
};
