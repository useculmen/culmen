import "@culmen/css/breadcrumb.css";
import { breadcrumbFixture, describeBreadcrumb } from "@culmen/conformance/breadcrumb";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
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
