import { hashUrl } from "@culmen/conformance/samples/hash-url";
import { writeUrlParam, type UrlCodec } from "@culmen/core/url-state";
import { cached, createScreenStore } from "./screen-store.ts";

export interface HashParam<T> {
  read: () => T;
  write: (value: T) => void;
}

export const createHashStore = <State extends object>(first: State) => {
  const { get, set, subscribe } = createScreenStore(first);
  const paramsOf = cached((search: string) => new URLSearchParams(search));
  return {
    get,
    set,
    subscribe: (listener: () => void) => {
      const stops = [subscribe(listener), hashUrl.subscribe(listener)];
      return () => {
        for (const stop of stops) stop();
      };
    },
    param: <T>(key: string, codec: UrlCodec<T>): HashParam<T> => {
      const parse = cached(codec.parse);
      let written: { raw: string | null; value: T } | undefined;
      return {
        read: () => {
          const raw = paramsOf(hashUrl.read()).get(key);
          if (written && written.raw !== raw) written = undefined;
          return written ? written.value : parse(raw);
        },
        write: (value) => {
          written = { raw: codec.serialize(value), value };
          writeUrlParam(hashUrl, key, codec, value);
          set({});
        },
      };
    },
  };
};
