import "@culmen/css/item.css";
import { describeItem, itemFixture } from "@culmen/conformance/item";
import { describe, expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Item } from "./index.ts";

describe("parts", () => {
  describeItem(({ class: className, ...props }, container) =>
    mount(
      <Item.Root {...props} className={className}>
        <Item.Media>{itemFixture.media}</Item.Media>
        <Item.Content>
          <Item.Title>{itemFixture.title}</Item.Title>
          <Item.Description>{itemFixture.description}</Item.Description>
        </Item.Content>
        <Item.Actions>{itemFixture.actions}</Item.Actions>
      </Item.Root>,
      container,
    ),
  );
});

describe("whole", () => {
  describeItem(({ class: className, ...props }, container) =>
    mount(
      <Item
        {...props}
        className={className}
        media={itemFixture.media}
        title={itemFixture.title}
        description={itemFixture.description}
        actions={itemFixture.actions}
      />,
      container,
    ),
  );
});

test("draws only the parts that its props give", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(<Item title="Ada Reyes" />, container);
  expect([...container.querySelectorAll("[class]")].map(({ className }) => className)).toEqual([
    "culmen-item",
    "culmen-item__content",
    "culmen-item__title",
  ]);
  dispose();
  container.remove();
});
