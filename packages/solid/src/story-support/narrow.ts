import { createSignal, onSettled } from "solid-js";

export function createNarrow(breakpoint: string) {
  const [narrow, setNarrow] = createSignal(false);
  onSettled(() => {
    const query = matchMedia(`(width < ${breakpoint})`);
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  });
  return narrow;
}
