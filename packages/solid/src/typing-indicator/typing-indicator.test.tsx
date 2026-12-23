import "@culmen/css/typing-indicator.css";
import { describeTypingIndicator } from "@culmen/conformance/typing-indicator";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { TypingIndicator } from "./typing-indicator.tsx";

describeTypingIndicator(
  (props, container) => {
    const dispose = render(() => <TypingIndicator names={["Ada Reyes"]} {...props} />, container);
    flush();
    return dispose;
  },
  (given, container) => {
    const [names, setNames] = createSignal(given);
    const dispose = render(() => <TypingIndicator names={names()} />, container);
    flush();
    return {
      update: (next) => {
        setNames(next);
        flush();
      },
      dispose,
    };
  },
);
