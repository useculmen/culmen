import "@culmen/css/table-of-contents.css";
import { describeTableOfContents } from "@culmen/conformance/table-of-contents";
import { render } from "@solidjs/web";
import { createSignal, flush, For } from "solid-js";
import { expect, test } from "vitest";
import { TableOfContents } from "./table-of-contents.tsx";

describeTableOfContents(
  (props, container) => {
    const dispose = render(() => <TableOfContents {...props} />, container);
    flush();
    return dispose;
  },
  {
    renderLive: (props, container) => {
      const [items, setItems] = createSignal(props.items);
      const dispose = render(() => <TableOfContents {...props} items={items()} />, container);
      flush();
      return {
        dispose,
        update: (next) => {
          setItems(next);
          flush();
        },
      };
    },
  },
);

const marked = () => document.querySelector("[aria-current]")?.textContent;

test("follows sections that arrive later, and keeps its links for equal items", async () => {
  const [ids, setIds] = createSignal<string[]>([]);
  const dispose = render(
    () => (
      <>
        <TableOfContents items={ids().map((id) => ({ id, label: id }))} />
        <For each={ids()}>
          {(id) => (
            <h2 id={id} style={{ position: "fixed", top: 0 }}>
              {id}
            </h2>
          )}
        </For>
      </>
    ),
    document.body,
  );
  setIds(["late"]);
  await expect.poll(marked).toBe("late");
  const link = document.querySelector("a");
  setIds(["late", "later"]);
  await expect.poll(() => document.querySelectorAll("a").length).toBe(2);
  await expect.poll(marked).toBe("later");
  expect(document.querySelector("a")).toBe(link);
  dispose();
});
