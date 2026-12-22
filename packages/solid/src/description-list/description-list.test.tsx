import "@culmen/css/description-list.css";
import {
  describeDescriptionList,
  descriptionListFixture,
} from "@culmen/conformance/description-list";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { describe } from "vitest";
import { DescriptionList } from "./description-list.tsx";

describe("parts", () => {
  describeDescriptionList((props, container) => {
    const dispose = render(
      () => (
        <DescriptionList.Root {...props}>
          <For each={descriptionListFixture}>
            {(entry) => (
              <DescriptionList.Item term={entry.term}>{entry.details}</DescriptionList.Item>
            )}
          </For>
        </DescriptionList.Root>
      ),
      container,
    );
    flush();
    return dispose;
  });
});

describe("whole", () => {
  describeDescriptionList((props, container) => {
    const dispose = render(
      () => <DescriptionList {...props} items={descriptionListFixture} />,
      container,
    );
    flush();
    return dispose;
  });
});
