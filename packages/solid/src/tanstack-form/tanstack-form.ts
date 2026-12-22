import {
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  untrack,
  type Accessor,
} from "solid-js";
import { FieldApi, FormApi } from "@tanstack/form-core";

interface Readable<TState> {
  readonly state: TState;
  subscribe(listener: () => void): { unsubscribe(): void };
}

interface Mountable<TOptions> {
  mount(): () => void;
  update(options: TOptions): void;
}

const track = (store: Readable<unknown>) => {
  const [version, setVersion] = createSignal(0);
  const bump = () => setVersion((current) => current + 1);
  onSettled(() => {
    const subscription = store.subscribe(bump);
    bump();
    return () => subscription.unsubscribe();
  });
  return version;
};

const mounted =
  <TOptions, TApi extends Mountable<TOptions>>(Api: new (options: TOptions) => TApi) =>
  (options: () => TOptions): TApi => {
    const api = new Api(untrack(options));
    createEffect(options, (next) => api.update(next));
    onSettled(() => api.mount());
    return api;
  };

const tracked =
  <TOptions, TApi extends Mountable<TOptions> & { store: Readable<unknown> }>(
    Api: new (options: TOptions) => TApi,
  ) =>
  (options: () => TOptions): Accessor<TApi> => {
    const api = mounted(Api)(options);
    const version = track(api.store);
    return () => (version(), api);
  };

export const createForm = mounted(FormApi);

const createTrackedField = tracked(FieldApi);

export function useStore<TState, TSelected = TState>(
  store: Readable<TState>,
  select: (state: TState) => TSelected = (state) => state as unknown as TSelected,
): Accessor<TSelected> {
  const version = track(store);
  return createMemo(() => (version(), select(store.state)));
}

type CreateField = typeof createTrackedField;

const attempts = (state: { submissionAttempts: number }) => state.submissionAttempts;

export const createField = ((options: Parameters<CreateField>[0]) => {
  const field = createTrackedField(options);
  const submitted = useStore(untrack(field).form.store, attempts);
  return () => (submitted(), field());
}) as CreateField;
