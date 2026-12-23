import { render } from "@solidjs/web";
import { createSignal, flush, type Component } from "solid-js";
import { afterEach, describe, expect, test } from "vitest";
import { ActivityLog } from "./activity-log/activity-log.tsx";
import { ErrorSummary } from "./error-summary/error-summary.tsx";

let dispose: (() => void) | undefined;

describe("a live region whose first item leaves as another joins", () => {
  afterEach(() => {
    dispose?.();
    document.body.replaceChildren();
  });

  const items = Array.from({ length: 6 }, (_, index) => ({
    title: `Entry ${index}`,
    message: `Entry ${index}`,
  }));
  const lists: [string, Component<{ items: typeof items }>][] = [
    ["ActivityLog", (props) => <ActivityLog entries={props.items} />],
    ["ErrorSummary", (props) => <ErrorSummary errors={props.items} autoFocus={false} />],
  ];

  test.each(
    lists.flatMap(([name, List]) => [
      { name, List, data: "the same objects", next: items.slice(1) },
      { name, List, data: "equal copies", next: structuredClone(items.slice(1)) },
    ]),
  )("$name changes only those two rows, given $data", ({ List, next }) => {
    const [given, setGiven] = createSignal(items.slice(0, 5));
    dispose = render(() => <List items={given()} />, document.body);
    flush();
    const observer = new MutationObserver(() => {});
    observer.observe(document.body, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    setGiven(next);
    flush();
    const changes = observer.takeRecords();
    observer.disconnect();
    const text = (nodes: "addedNodes" | "removedNodes") =>
      changes.flatMap((change) => [...change[nodes]].map((node) => node.textContent));
    expect(changes.every((change) => change.type === "childList")).toBe(true);
    expect(text("removedNodes")).toEqual(["Entry 0"]);
    expect(text("addedNodes")).toEqual(["Entry 5"]);
  });
});
