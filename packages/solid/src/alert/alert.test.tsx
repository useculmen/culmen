import "@culmen/css/alert.css";
import { alertFixture, describeAlert } from "@culmen/conformance/alert";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Alert } from "./alert.tsx";

describeAlert((props, container) => {
  const dispose = render(
    () => (
      <Alert.Root {...props}>
        <Alert.Title>{alertFixture.title}</Alert.Title>
        <Alert.Description>{alertFixture.description}</Alert.Description>
      </Alert.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
