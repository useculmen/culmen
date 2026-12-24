import "@culmen/css/card.css";
import { cardFixture, describeCard } from "@culmen/conformance/card";
import { describe, expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Card } from "./index.ts";

describe("parts", () => {
  describeCard(({ class: className, ...props }, container) => {
    return mount(
      <Card.Root {...props} className={className}>
        <Card.Header>
          <Card.Title>{cardFixture.title}</Card.Title>
          <Card.Description>{cardFixture.description}</Card.Description>
        </Card.Header>
        <Card.Content>{cardFixture.content}</Card.Content>
        <Card.Footer>{cardFixture.footer}</Card.Footer>
      </Card.Root>,
      container,
    );
  });
});

describe("whole", () => {
  describeCard(({ class: className, ...props }, container) => {
    return mount(
      <Card
        {...props}
        className={className}
        title={cardFixture.title}
        description={cardFixture.description}
        footer={cardFixture.footer}
      >
        {cardFixture.content}
      </Card>,
      container,
    );
  });
});

test("renders the title at the level the outline needs", () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = mount(<Card.Title level={2}>Title</Card.Title>, host);
  expect(host.querySelector(".culmen-card__title")?.tagName).toBe("H2");
  dispose();
  host.remove();
});

test("draws a whole card from its props, without the parts it does not need", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(
    <Card title="Plan" headingLevel={2} footer="Buy">
      Details
    </Card>,
    container,
  );
  expect(container.querySelector("h2")!.textContent).toBe("Plan");
  expect(container.querySelector(".culmen-card__description")).toBeNull();
  expect(container.querySelector(".culmen-card__content")!.textContent).toBe("Details");
  expect(container.querySelector(".culmen-card__footer")!.textContent).toBe("Buy");
  dispose();
  container.remove();
});

test("draws no part for content that shows nothing", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(<Card title="Seat" description={false} footer={null} />, container);
  expect([...container.querySelectorAll("[class]")].map(({ className }) => className)).toEqual([
    "culmen-card",
    "culmen-card__header",
    "culmen-card__title",
  ]);
  dispose();
  container.remove();
});
