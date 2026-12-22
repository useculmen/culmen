import "@culmen/css/description-list.css";
import {
  describeDescriptionList,
  descriptionListFixture,
} from "@culmen/conformance/description-list";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { DescriptionList } from "./description-list.tsx";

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
