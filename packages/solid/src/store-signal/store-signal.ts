import { createSignal, onSettled, untrack, type Accessor } from "solid-js";

export function createStoreSignal<T>(
  subscribe: (listener: () => void) => () => void,
  read: () => T,
): Accessor<T> {
  const [value, setValue] = createSignal<T>(untrack(read) as Exclude<T, Function>);
  const follow = () => {
    setValue(() => read());
  };
  onSettled(() => {
    follow();
    return subscribe(follow);
  });
  return value;
}
