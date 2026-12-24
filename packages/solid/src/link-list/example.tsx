import "@culmen/css/link-list.css";
import { For } from "solid-js";
import { LinkList } from "./link-list.tsx";

const issues = [
  { id: "142", title: "Sort order is lost on reload" },
  { id: "143", title: "Add a phone layout" },
];

export function Example() {
  return (
    <LinkList.Root aria-label="Issues">
      <For each={issues} keyed={(issue) => issue.id}>
        {(issue) => (
          <LinkList.Item href={`/issues/${issue().id}`} current={issue().id === "142"}>
            {issue().title}
          </LinkList.Item>
        )}
      </For>
    </LinkList.Root>
  );
}
