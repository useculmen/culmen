import "@culmen/css/load-state.css";
import { describeLoadState } from "@culmen/conformance/load-state";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { LoadState } from "./load-state.tsx";

describeLoadState((props, container) => {
  const [given, setGiven] = createSignal(props);
  const dispose = render(() => <LoadState {...given()} />, container);
  flush();
  return {
    set: (next) => {
      setGiven((last) => ({ ...last, ...next }));
      flush();
    },
    dispose,
  };
});
