import "@culmen/css/item.css";
import { describeItem, itemFixture } from "@culmen/conformance/item";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, test } from "vitest";
import { Item } from "./item.tsx";

describe("parts", () => {
  describeItem((props, container) => {
    const dispose = render(
      () => (
        <Item.Root {...props}>
          <Item.Media>{itemFixture.media}</Item.Media>
          <Item.Content>
            <Item.Title>{itemFixture.title}</Item.Title>
            <Item.Description>{itemFixture.description}</Item.Description>
          </Item.Content>
          <Item.Actions>{itemFixture.actions}</Item.Actions>
        </Item.Root>
      ),
      container,
    );
    flush();
    return dispose;
  });
});

describe("whole", () => {
  describeItem((props, container) => {
    const dispose = render(
      () => (
        <Item
          {...props}
          media={itemFixture.media}
          title={itemFixture.title}
          description={itemFixture.description}
          actions={itemFixture.actions}
        />
      ),
      container,
    );
    flush();
    return dispose;
  });
});

test("draws only the parts that its props give", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <Item title="Ada Reyes" />, container);
  flush();
  expect([...container.querySelectorAll("[class]")].map(({ className }) => className)).toEqual([
    "culmen-item",
    "culmen-item__content",
    "culmen-item__title",
  ]);
  dispose();
  container.remove();
});
