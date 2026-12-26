import "@culmen/css/table-of-contents.css";
import { describeTableOfContents } from "@culmen/conformance/table-of-contents";
import { StrictMode } from "react";
import { expect, test } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { TableOfContents } from "./table-of-contents.tsx";

describeTableOfContents(
  ({ class: className, ...props }, container) =>
    mount(
      <StrictMode>
        <TableOfContents {...props} className={className} />
      </StrictMode>,
      container,
    ),
  {
    renderLive: ({ class: className, items: first, ...props }, container) => {
      const { dispose, set } = mountWith(
        first,
        (items) => (
          <StrictMode>
            <TableOfContents {...props} items={items} className={className} />
          </StrictMode>
        ),
        container,
      );
      return { dispose, update: set };
    },
  },
);

const marked = () => document.querySelector("[aria-current]")?.textContent;

test("follows sections that arrive later, and keeps its links for equal items", async () => {
  const { dispose, set } = mountWith<string[]>(
    [],
    (ids) => (
      <>
        <TableOfContents items={ids.map((id) => ({ id, label: id }))} />
        {ids.map((id) => (
          <h2 key={id} id={id} style={{ position: "fixed", top: 0 }}>
            {id}
          </h2>
        ))}
      </>
    ),
    document.body,
  );
  set(["late"]);
  await expect.poll(marked).toBe("late");
  const link = document.querySelector("a");
  set(["late", "later"]);
  await expect.poll(() => document.querySelectorAll("a").length).toBe(2);
  await expect.poll(marked).toBe("later");
  expect(document.querySelector("a")).toBe(link);
  dispose();
});
