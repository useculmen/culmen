import { useRef, useState } from "react";
import { useKeptCallback } from "../use-kept.ts";

type Load = () => Promise<unknown>;

export interface Loader<T extends Load> {
  library: Awaited<ReturnType<T>> | undefined;
  load: () => void;
}

export function useLoader<T extends Load>(given: T | null | undefined): Loader<T> {
  const [loaded, setLoaded] = useState<{ library: Awaited<ReturnType<T>> }>();
  const isLoading = useRef(false);
  const load = useKeptCallback(() => {
    if (isLoading.current || !given) return;
    isLoading.current = true;
    given().then(
      (library) => setLoaded({ library: library as Awaited<ReturnType<T>> }),
      () => {
        isLoading.current = false;
      },
    );
  });
  return { library: loaded?.library, load };
}
