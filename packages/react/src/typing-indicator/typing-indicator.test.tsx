import "@culmen/css/typing-indicator.css";
import { describeTypingIndicator } from "@culmen/conformance/typing-indicator";
import { mount, mountWith } from "../story-support/mount.tsx";
import { TypingIndicator } from "./typing-indicator.tsx";

describeTypingIndicator(
  ({ class: className, ...props }, container) =>
    mount(<TypingIndicator names={["Ada Reyes"]} {...props} className={className} />, container),
  (given, container) => {
    const { set, dispose } = mountWith(
      given,
      (names) => <TypingIndicator names={names} />,
      container,
    );
    return { update: set, dispose };
  },
);
