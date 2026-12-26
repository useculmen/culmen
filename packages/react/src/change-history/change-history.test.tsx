import "@culmen/css/change-history.css";
import { describeChangeHistory } from "@culmen/conformance/change-history";
import { mountWith } from "../story-support/mount.tsx";
import { ChangeHistory } from "./change-history.tsx";

describeChangeHistory((props, container) => {
  let given = props;
  const { set, dispose } = mountWith(
    props,
    ({ class: className, ...shown }) => <ChangeHistory {...shown} className={className} />,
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
