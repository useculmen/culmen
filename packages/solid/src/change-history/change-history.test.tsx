import "@culmen/css/change-history.css";
import { describeChangeHistory } from "@culmen/conformance/change-history";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { ChangeHistory } from "./change-history.tsx";

describeChangeHistory((props, container) => {
  const [given, setGiven] = createSignal(props);
  const dispose = render(() => <ChangeHistory {...given()} />, container);
  flush();
  return {
    set: (next) => {
      setGiven((all) => ({ ...all, ...next }));
      flush();
    },
    dispose,
  };
});
