import "@culmen/css/response-compare.css";
import { describeResponseCompare, responsesFixture } from "@culmen/conformance/response-compare";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { ResponseCompare } from "./response-compare.tsx";

describeResponseCompare(
  ({ children: _children, ...props }, container) => {
    const dispose = render(
      () => (
        <ResponseCompare
          aria-label="Responses"
          responses={responsesFixture}
          primary="deep"
          {...props}
        >
          {(response) => response().text}
        </ResponseCompare>
      ),
      container,
    );
    flush();
    return dispose;
  },
  ({ children: _children, ...props }, container) => {
    const [responses, setResponses] = createSignal(props.responses);
    const dispose = render(
      () => (
        <ResponseCompare aria-label="Responses" {...props} responses={responses()}>
          {(response) => response().text}
        </ResponseCompare>
      ),
      container,
    );
    flush();
    return {
      update: (next) => {
        setResponses(next);
        flush();
      },
      dispose,
    };
  },
);
