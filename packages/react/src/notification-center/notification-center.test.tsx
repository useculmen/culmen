import "@culmen/css/notification-center.css";
import {
  describeNotificationCenter,
  type NotificationCenterContract,
} from "@culmen/conformance/notification-center";
import { mountWith } from "../story-support/mount.tsx";
import { Center, List } from "./notification-center.tsx";

const draw =
  (Part: typeof Center | typeof List) =>
  (first: NotificationCenterContract, container: HTMLElement) =>
    mountWith(
      first,
      ({ class: className, ...props }) => <Part {...props} className={className} />,
      container,
    );

describeNotificationCenter(draw(List), draw(Center));
