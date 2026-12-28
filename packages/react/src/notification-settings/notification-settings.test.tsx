import "@culmen/css/notification-settings.css";
import { describeNotificationSettings } from "@culmen/conformance/notification-settings";
import { mountWith } from "../story-support/mount.tsx";
import { NotificationSettings } from "./notification-settings.tsx";

describeNotificationSettings((props, container) => {
  let given = props;
  const { set, dispose } = mountWith(
    props,
    ({ class: className, ...shown }) => <NotificationSettings {...shown} className={className} />,
    container,
  );
  return {
    set: (next) => {
      given = { ...given, ...next };
      set(given);
    },
    dispose,
  };
});
