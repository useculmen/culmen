import "@culmen/css/card.css";
import { cardFixture, describeCard } from "@culmen/conformance/card";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Card } from "./card.tsx";

describeCard((props, container) => {
  const dispose = render(
    () => (
      <Card.Root {...props}>
        <Card.Header>
          <Card.Title>{cardFixture.title}</Card.Title>
          <Card.Description>{cardFixture.description}</Card.Description>
        </Card.Header>
        <Card.Content>{cardFixture.content}</Card.Content>
        <Card.Footer>{cardFixture.footer}</Card.Footer>
      </Card.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
