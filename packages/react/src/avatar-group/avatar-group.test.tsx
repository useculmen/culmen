import "@culmen/css/avatar-group.css";
import { avatarGroupFixture, describeAvatarGroup } from "@culmen/conformance/avatar-group";
import { mount } from "../story-support/mount.tsx";
import { AvatarGroup } from "./index.ts";

describeAvatarGroup(({ class: className, ...props }, container) =>
  mount(
    <AvatarGroup {...avatarGroupFixture} max={2} {...props} className={className} />,
    container,
  ),
);
