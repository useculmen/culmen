import "@culmen/css/markdown.css";
import { describeMarkdown } from "@culmen/conformance/markdown";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { Markdown } from "./markdown.tsx";

describeMarkdown(
  (props, container) => {
    const dispose = render(() => <Markdown {...props} />, container);
    flush();
    return dispose;
  },
  (container) => {
    const [source, setSource] = createSignal("");
    const [streaming, setStreaming] = createSignal(true);
    const dispose = render(
      () => <Markdown streaming={streaming()}>{source()}</Markdown>,
      container,
    );
    return {
      dispose,
      write: async (next, done) => {
        setSource(next);
        setStreaming(!done);
        flush();
      },
    };
  },
);
