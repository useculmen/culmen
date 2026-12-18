import "@culmen/css/item.css";
import { describeItem, itemFixture } from "@culmen/conformance/item";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Item } from "./item.tsx";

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
