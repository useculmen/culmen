import "@culmen/css/link-list.css";
import { describeLinkList, linkListFixture } from "@culmen/conformance/link-list";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { LinkList } from "./link-list.tsx";

describeLinkList((props, container) => {
  const dispose = render(
    () => (
      <LinkList.Root {...props}>
        <For each={linkListFixture}>
          {(entry) => (
            <LinkList.Item href={entry.href} current={"current" in entry}>
              {entry.label}
            </LinkList.Item>
          )}
        </For>
      </LinkList.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
