import { createSignal, onSettled, type Accessor } from "solid-js";
import { sharedConfig } from "solid-js/internal";
import {
  browserUrl,
  opensHere,
  withUrlParam,
  writeUrlParam,
  type UrlCodec,
  type UrlHistory,
  type UrlSource,
} from "@culmen/core/url-state";

export interface UrlStateOptions {
  source?: UrlSource;
  history?: UrlHistory;
}

export interface UrlLink {
  href: string;
  onClick: (event: MouseEvent) => void;
}

export function createUrlState<T>(
  key: string,
  codec: UrlCodec<T>,
  options: UrlStateOptions = {},
): [Accessor<T>, (value: T) => void, (value: T) => UrlLink] {
  const source = options.source ?? browserUrl;
  const history = options.history ?? "replace";
  const start = ((sharedConfig.hydrating && source.readOnServer) || source.read)();
  const [search, setSearch] = createSignal(start);
  const rawParam = (from: string) => new URLSearchParams(from).get(key);
  let raw = rawParam(start);
  const [value, setValue] = createSignal<T>(codec.parse(raw) as Exclude<T, Function>);
  const follow = () => {
    const now = source.read();
    setSearch(now);
    const next = rawParam(now);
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
  const linkTo = (next: T): UrlLink => ({
    href: `?${withUrlParam(search(), key, codec, next)}`,
    onClick: (event) => {
      if (!opensHere(event)) return;
      event.preventDefault();
      set(next);
    },
  });
  return [value, set, linkTo];
}
