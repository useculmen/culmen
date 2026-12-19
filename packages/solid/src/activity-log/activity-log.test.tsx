import "@culmen/css/activity-log.css";
import { activityLogFixture, describeActivityLog } from "@culmen/conformance/activity-log";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { ActivityLog } from "./activity-log.tsx";

describeActivityLog((props, container) => {
  const dispose = render(() => <ActivityLog entries={activityLogFixture} {...props} />, container);
  flush();
  return dispose;
});
