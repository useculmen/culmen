import "@culmen/css/approval-request.css";
import { describeApprovalRequest } from "@culmen/conformance/approval-request";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { ApprovalRequest } from "./approval-request.tsx";

describeApprovalRequest((props, container) => {
  const dispose = render(
    () => (
      <ApprovalRequest
        onApprove={() => {}}
        onDeny={() => {}}
        {...(props.alwaysAllowLabel ? { onAlwaysAllow: () => {} } : {})}
        {...props}
      />
    ),
    container,
  );
  flush();
  return dispose;
});
