import "@culmen/css/accordion.css";
import { accordionFixture, describeAccordion } from "@culmen/conformance/accordion";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { describe } from "vitest";
import { Accordion } from "./accordion.tsx";

describe("parts", () => {
  describeAccordion((props, container) => {
    const dispose = render(
      () => (
        <Accordion.Root {...props}>
          <For each={accordionFixture}>
            {(item) => (
              <Accordion.Item value={item.value} disabled={"disabled" in item}>
                <Accordion.Header>
                  <Accordion.Trigger>{item.trigger}</Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Panel>{item.panel}</Accordion.Panel>
              </Accordion.Item>
            )}
          </For>
        </Accordion.Root>
      ),
      container,
    );
    flush();
    return dispose;
  });
});

describe("whole", () => {
  describeAccordion((props, container) => {
    const dispose = render(
      () => (
        <Accordion
          {...props}
          items={accordionFixture.map((item) => ({
            value: item.value,
            label: item.trigger,
            content: item.panel,
            disabled: "disabled" in item,
          }))}
        />
      ),
      container,
    );
    flush();
    return dispose;
  });
});
