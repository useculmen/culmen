import "@culmen/css/virtual-list.css";
import { describeVirtualList } from "@culmen/conformance/virtual-list";
import { render } from "@solidjs/web";
import { createSignal, createStore, flush, omit } from "solid-js";
import { expect, test } from "vitest";
import { VirtualList } from "./virtual-list.tsx";

describeVirtualList((props, container) => {
  const [rows, setRows] = createSignal(props.rows.map((text) => ({ text })));
  const rest = omit(props, "rows");
  const dispose = render(
    () => (
      <VirtualList {...rest} items={rows()} itemKey={(row) => row.text}>
        {(row) => <button type="button">{row().text}</button>}
      </VirtualList>
    ),
    container,
  );
  flush();
  return {
    dispose,
    setRows: (next) => {
      setRows(next.map((text) => ({ text })));
      flush();
    },
  };
});

test("follows rows that a store changes in place", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const [data, setData] = createStore({ rows: [] as { id: string; text: string }[] });
  const dispose = render(
    () => (
      <VirtualList aria-label="Jobs" items={data.rows} itemKey={(row) => row.id}>
        {(row) => <p>{row().text}</p>}
      </VirtualList>
    ),
    container,
  );
  flush();
  for (const text of ["First", "Second"]) {
    setData((next) => {
      next.rows.push({ id: text, text });
    });
    flush();
    await expect.poll(() => container.textContent).toContain(text);
  }
  dispose();
  container.remove();
});
