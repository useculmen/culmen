import "@culmen/css/field.css";
import "@culmen/css/text-field.css";
import { describeTextField, type GroupedTextProps } from "@culmen/conformance/text-field";
import { StrictMode } from "react";
import { mount, mountWith } from "../story-support/mount.tsx";
import { TextField } from "./text-field.tsx";

describeTextField(
  ({ class: className, ...props }, container) =>
    mount(<TextField {...props} className={className} />, container),
  {
    renderChanging: (first, container) =>
      mountWith<GroupedTextProps>(
        first,
        ({ class: className, maxlength, ...props }) => (
          <StrictMode>
            <TextField {...props} className={className} maxLength={maxlength} />
          </StrictMode>
        ),
        container,
      ),
  },
);
