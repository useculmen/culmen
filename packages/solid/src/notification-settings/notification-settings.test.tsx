import "@culmen/css/notification-settings.css";
import { describeNotificationSettings } from "@culmen/conformance/notification-settings";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { NotificationSettings } from "./notification-settings.tsx";

describeNotificationSettings((props, container) => {
  const [given, setGiven] = createSignal(props);
  const dispose = render(() => <NotificationSettings {...given()} />, container);
  flush();
  return {
    set: (next) => {
      setGiven((all) => ({ ...all, ...next }));
      flush();
    },
    dispose,
  };
});
