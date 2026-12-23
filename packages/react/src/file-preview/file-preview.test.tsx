import "@culmen/css/file-preview.css";
import { describeFilePreview } from "@culmen/conformance/file-preview";
import { mount } from "../story-support/mount.tsx";
import { FilePreview } from "./file-preview.tsx";

describeFilePreview(({ class: className, ...props }, container) =>
  mount(<FilePreview name="lease.pdf" {...props} className={className} />, container),
);
