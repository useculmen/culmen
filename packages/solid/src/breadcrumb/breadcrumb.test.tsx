import "@culmen/css/breadcrumb.css";
import { breadcrumbFixture, describeBreadcrumb } from "@culmen/conformance/breadcrumb";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { expect, test } from "vitest";
import { Breadcrumb } from "./breadcrumb.tsx";

describeBreadcrumb((props, container) => {
  const dispose = render(
    () => (
      <Breadcrumb.Root {...props}>
        <For each={breadcrumbFixture}>
          {(item) => (
            <Breadcrumb.Item {...("href" in item ? { href: item.href } : { current: true })}>
              {item.label}
            </Breadcrumb.Item>
          )}
        </For>
      </Breadcrumb.Root>
    ),
    container,
  );
  flush();
  return dispose;
});

test("puts the switcher after the name, outside the link", () => {
  const dispose = render(
    () => (
      <Breadcrumb.Item href="/acme" switcher={<button type="button">Switch</button>}>
        Acme
      </Breadcrumb.Item>
    ),
    document.body,
  );
  flush();
  const item = document.querySelector("li")!;
  expect([...item.children].map((child) => child.localName)).toEqual(["a", "button"]);
  dispose();
});
