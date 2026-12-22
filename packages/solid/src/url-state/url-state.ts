import { createSignal, onSettled, type Accessor } from "solid-js";
import { sharedConfig } from "solid-js/internal";
import {
  browserUrl,
  writeUrlParam,
  type UrlCodec,
  type UrlHistory,
  type UrlSource,
} from "@culmen/core/url-state";

export interface UrlStateOptions {
  source?: UrlSource;
  history?: UrlHistory;
}

export function createUrlState<T>(
  key: string,
  codec: UrlCodec<T>,
  options: UrlStateOptions = {},
): [Accessor<T>, (value: T) => void] {
  const source = options.source ?? browserUrl;
  const history = options.history ?? "replace";
  const rawParam = (read = source.read) => new URLSearchParams(read()).get(key);
  let raw = rawParam(sharedConfig.hydrating ? source.readOnServer : undefined);
  const [value, setValue] = createSignal<T>(codec.parse(raw) as Exclude<T, Function>);
  const follow = () => {
    const next = rawParam();
    if (next === raw) return;
    raw = next;
    setValue(() => codec.parse(next));
  };
  onSettled(() => {
    follow();
    return source.subscribe(follow);
  });
  const set = (next: T) => {
    raw = codec.serialize(next);
    setValue(() => next);
    writeUrlParam(source, key, codec, next, history);
  };
  return [value, set];
}
