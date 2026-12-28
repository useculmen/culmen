import "@culmen/css/log-viewer.css";
import { describeLogViewer } from "@culmen/conformance/log-viewer";
import { render } from "@solidjs/web";
import { createSignal, createStore, flush, omit } from "solid-js";
import { expect, test } from "vitest";
import { LogViewer } from "./log-viewer.tsx";

describeLogViewer((props, container) => {
  const [lines, setLines] = createSignal(props.lines);
  const rest = omit(props, "lines");
  const dispose = render(() => <LogViewer {...rest} lines={lines()} />, container);
  flush();
  return {
    dispose,
    setLines: (next) => {
      setLines(next);
      flush();
    },
  };
});

test("searches the text that a store writes into a line in place", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const [data, setData] = createStore({ lines: [{ id: "1", text: "Compiling" }] });
  const dispose = render(
    () => <LogViewer aria-label="Build" lines={data.lines} query="finished" />,
    container,
  );
  flush();
  const found = () => container.querySelector(".culmen-log-viewer__found")!.textContent;
  expect(found()).toBe("No matches");
  setData((next) => {
    next.lines[0]!.text += " finished";
  });
  flush();
  expect(found()).toBe("1 match");
  dispose();
  container.remove();
});
