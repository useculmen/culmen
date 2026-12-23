import "@culmen/css/field.css";
import "@culmen/css/file-upload.css";
import { describeFileUpload } from "@culmen/conformance/file-upload";
import { mount } from "../story-support/mount.tsx";
import { FileUpload } from "./file-upload.tsx";

describeFileUpload(({ class: className, ...props }, container) =>
  mount(<FileUpload {...props} className={className} />, container),
);
