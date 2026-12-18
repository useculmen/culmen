import "@culmen/css/message.css";
import { describeMessage } from "@culmen/conformance/message";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Message } from "./message.tsx";

describeMessage((props, container) => {
  const dispose = render(() => <Message {...props} />, container);
  flush();
  return dispose;
});
