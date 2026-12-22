import "@culmen/css/icon-button.css";
import "@culmen/css/message-actions.css";
import { describeMessageActions } from "@culmen/conformance/message-actions";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { MessageActions } from "./message-actions.tsx";

describeMessageActions((props, container) => {
  const dispose = render(
    () => <MessageActions copyText="" onRetry={() => {}} onFeedback={() => {}} {...props} />,
    container,
  );
  flush();
  return dispose;
});
