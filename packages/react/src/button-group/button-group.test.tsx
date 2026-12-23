import "@culmen/css/button.css";
import "@culmen/css/button-group.css";
import { buttonGroupFixture, describeButtonGroup } from "@culmen/conformance/button-group";
import { Button } from "../button/button.tsx";
import { mount } from "../story-support/mount.tsx";
import { ButtonGroup } from "./button-group.tsx";

describeButtonGroup(({ class: className, ...props }, container) =>
  mount(
    <ButtonGroup {...props} className={className} aria-label={buttonGroupFixture.label}>
      {buttonGroupFixture.buttons.map((label) => (
        <Button key={label} variant="outline">
          {label}
        </Button>
      ))}
    </ButtonGroup>,
    container,
  ),
);
