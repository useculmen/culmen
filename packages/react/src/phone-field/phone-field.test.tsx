import "@culmen/css/phone-field.css";
import { describePhoneField, phoneNumbers } from "@culmen/conformance/phone-field";
import { StrictMode } from "react";
import { mount, mountWith } from "../story-support/mount.tsx";
import { PhoneField } from "./phone-field.tsx";
import type { PhoneFieldProps } from "./types.ts";

describePhoneField(
  ({ class: className, readonly, ...props }, container) =>
    mount(
      <StrictMode>
        <PhoneField
          numbers={phoneNumbers}
          {...props}
          className={className}
          readOnly={readonly ?? false}
        />
      </StrictMode>,
      container,
    ),
  {
    renderChanging: (first, container) =>
      mountWith<Partial<PhoneFieldProps>>(
        first,
        (props) => (
          <StrictMode>
            <PhoneField label="Phone" numbers={phoneNumbers} {...props} />
          </StrictMode>
        ),
        container,
      ),
  },
);
