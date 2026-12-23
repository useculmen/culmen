import "@culmen/css/button.css";
import "@culmen/css/toolbar.css";
import { describeToolbar, toolbarFixture } from "@culmen/conformance/toolbar";
import { mount } from "../story-support/mount.tsx";
import { Toolbar } from "./index.ts";

const { label, group, buttons, link } = toolbarFixture;

describeToolbar(({ class: className, ...props }, container) =>
  mount(
    <Toolbar.Root {...props} className={className} aria-label={label}>
      <Toolbar.Group aria-label={group}>
        {buttons.map((button) => (
          <Toolbar.Button
            key={button.label}
            {...(button.pressed ? { "aria-pressed": "true" as const } : {})}
          >
            {button.label}
          </Toolbar.Button>
        ))}
      </Toolbar.Group>
      <Toolbar.Separator />
      <Toolbar.Link href={link.href}>{link.label}</Toolbar.Link>
    </Toolbar.Root>,
    container,
  ),
);
