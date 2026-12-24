import "@culmen/css/breadcrumb.css";
import { breadcrumbFixture, describeBreadcrumb } from "@culmen/conformance/breadcrumb";
import { expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Breadcrumb } from "./index.ts";

describeBreadcrumb(({ class: className, ...props }, container) =>
  mount(
    <Breadcrumb.Root {...props} className={className}>
      {breadcrumbFixture.map((item) => (
        <Breadcrumb.Item
          key={item.label}
          {...("href" in item ? { href: item.href } : { current: true })}
        >
          {item.label}
        </Breadcrumb.Item>
      ))}
    </Breadcrumb.Root>,
    container,
  ),
);

test("puts the switcher after the name, outside the link", () => {
  const dispose = mount(
    <Breadcrumb.Item href="/acme" switcher={<button type="button">Switch</button>}>
      Acme
    </Breadcrumb.Item>,
    document.body,
  );
  const item = document.querySelector("li")!;
  expect([...item.children].map((child) => child.localName)).toEqual(["a", "button"]);
  dispose();
});
