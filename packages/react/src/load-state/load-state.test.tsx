import "@culmen/css/load-state.css";
import { describeLoadState, type LoadStateContract } from "@culmen/conformance/load-state";
import { mountWith } from "../story-support/mount.tsx";
import { LoadState } from "./load-state.tsx";

describeLoadState((props, container) => {
  let given: LoadStateContract = props;
  const { set, dispose } = mountWith(
    given,
    ({ class: className, ...rest }) => <LoadState {...rest} className={className} />,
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
