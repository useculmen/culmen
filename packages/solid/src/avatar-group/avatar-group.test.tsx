import "@culmen/css/avatar-group.css";
import { avatarGroupFixture, describeAvatarGroup } from "@culmen/conformance/avatar-group";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { AvatarGroup } from "./avatar-group.tsx";

describeAvatarGroup((props, container) => {
  const dispose = render(
    () => <AvatarGroup {...avatarGroupFixture} max={2} {...props} />,
    container,
  );
  flush();
  return dispose;
});
