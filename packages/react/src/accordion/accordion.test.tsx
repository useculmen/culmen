import "@culmen/css/accordion.css";
import { accordionFixture, describeAccordion } from "@culmen/conformance/accordion";
import { describe } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Accordion } from "./index.ts";

describe("parts", () => {
  describeAccordion(({ class: className, ...props }, container) =>
    mount(
      <Accordion.Root {...props} className={className}>
        {accordionFixture.map((item) => (
          <Accordion.Item key={item.value} value={item.value} disabled={"disabled" in item}>
            <Accordion.Header>
              <Accordion.Trigger>{item.trigger}</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel>{item.panel}</Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion.Root>,
      container,
    ),
  );
});

describe("whole", () => {
  describeAccordion(({ class: className, ...props }, container) =>
    mount(
      <Accordion
        {...props}
        className={className}
        items={accordionFixture.map((item) => ({
          value: item.value,
          label: item.trigger,
          content: item.panel,
          disabled: "disabled" in item,
        }))}
      />,
      container,
    ),
  );
});
