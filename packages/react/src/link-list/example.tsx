"use client";

import "@culmen/css/link-list.css";
import { LinkList } from "./index.ts";

const issues = [
  { id: "142", title: "Sort order is lost on reload" },
  { id: "143", title: "Add a phone layout" },
];

export function Example() {
  return (
    <LinkList.Root aria-label="Issues">
      {issues.map((issue) => (
        <LinkList.Item key={issue.id} href={`/issues/${issue.id}`} current={issue.id === "142"}>
          {issue.title}
        </LinkList.Item>
      ))}
    </LinkList.Root>
  );
}
