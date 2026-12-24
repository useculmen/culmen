import "@culmen/css/attachments.css";
import { attachmentsFixture, describeAttachments } from "@culmen/conformance/attachments";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Attachments } from "./attachments.tsx";

describeAttachments(
  ({ class: className, ...props }, container) =>
    mount(
      <Attachments attachments={attachmentsFixture} {...props} className={className} />,
      container,
    ),
  ({ class: className, ...props }, container) => {
    const { set, dispose } = mountWith(
      props.attachments,
      (attachments) => <Attachments {...props} attachments={attachments} className={className} />,
      container,
    );
    return { update: set, dispose };
  },
);
