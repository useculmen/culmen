import "@culmen/css/button.css";
import "@culmen/css/toolbar.css";
import { describeToolbar, toolbarFixture } from "@culmen/conformance/toolbar";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { Toolbar } from "./toolbar.tsx";

describeToolbar((props, container) => {
  const { label, group, buttons, link } = toolbarFixture;
  const dispose = render(
    () => (
      <Toolbar.Root {...props} aria-label={label}>
        <Toolbar.Group aria-label={group}>
          <For each={buttons}>
            {(button) => (
              <Toolbar.Button {...(button.pressed ? { "aria-pressed": "true" as const } : {})}>
                {button.label}
              </Toolbar.Button>
            )}
          </For>
        </Toolbar.Group>
        <Toolbar.Separator />
        <Toolbar.Link href={link.href}>{link.label}</Toolbar.Link>
      </Toolbar.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
