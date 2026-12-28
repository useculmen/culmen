import "@culmen/css/notification-center.css";
import {
  describeNotificationCenter,
  type NotificationCenterContract,
} from "@culmen/conformance/notification-center";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { NotificationCenter } from "./notification-center.tsx";

const draw =
  (Part: typeof NotificationCenter | typeof NotificationCenter.List) =>
  (first: NotificationCenterContract, container: HTMLElement) => {
    const [props, setProps] = createSignal(first);
    const dispose = render(() => <Part {...props()} />, container);
    flush();
    return {
      dispose,
      set: (next: NotificationCenterContract) => {
        setProps(next);
        flush();
      },
    };
  };

describeNotificationCenter(draw(NotificationCenter.List), draw(NotificationCenter));
