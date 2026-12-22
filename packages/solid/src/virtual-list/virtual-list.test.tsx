import "@culmen/css/virtual-list.css";
import { describeVirtualList } from "@culmen/conformance/virtual-list";
import { render } from "@solidjs/web";
import { createSignal, flush, omit } from "solid-js";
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
