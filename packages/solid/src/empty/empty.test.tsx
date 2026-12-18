import "@culmen/css/empty.css";
import { describeEmpty, emptyFixture } from "@culmen/conformance/empty";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Empty } from "./empty.tsx";

describeEmpty((props, container) => {
  const dispose = render(
    () => (
      <Empty.Root {...props}>
        <Empty.Media>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <path d={emptyFixture.icon} />
          </svg>
        </Empty.Media>
        <Empty.Title>{emptyFixture.title}</Empty.Title>
        <Empty.Description>{emptyFixture.description}</Empty.Description>
        <Empty.Actions>{emptyFixture.actions}</Empty.Actions>
      </Empty.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
