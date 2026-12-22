import "@culmen/css/field.css";
import "@culmen/css/password-field.css";
import { describePasswordField } from "@culmen/conformance/password-field";
import { mount } from "../story-support/mount.tsx";
import { PasswordField } from "./password-field.tsx";

describePasswordField(({ class: className, autocomplete: autoComplete, ...props }, container) =>
  mount(
    <PasswordField
      {...props}
      {...(autoComplete && { autoComplete: autoComplete as "new-password" })}
      className={className}
    />,
    container,
  ),
);
