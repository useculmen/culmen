import "@culmen/css/button.css";
import "@culmen/css/drawer.css";
import "@culmen/css/toast.css";
import { expect, test } from "vitest";
import { describeDrawer } from "@culmen/conformance/drawer";
import { downloadIcon } from "@culmen/icons";
import { mount } from "../story-support/mount.tsx";
import { createToaster, Toaster } from "../toast/index.ts";
import { Drawer } from "./index.ts";

const savedToast = (title: string) => {
  const toaster = createToaster({ duration: Infinity });
  toaster(title);
  return toaster;
};

const own = (id: string | undefined) => (id === undefined ? {} : { id });

describeDrawer((props, container) =>
  mount(
    <>
      <Drawer.Root
        defaultOpen={props.defaultOpen ?? false}
        side={props.side ?? "right"}
        size={props.size ?? "md"}
        onExpandedChange={(expanded, details) => props.onExpandedChange?.(expanded, details)}
        {...(props.snapPoints && { snapPoints: props.snapPoints })}
        onSnapPointChange={(point) => props.onSnapPointChange?.(point)}
      >
        <Drawer.Trigger>Filters</Drawer.Trigger>
        <Drawer.Content className={props.class} keepMounted={props.isKeptMounted ?? false}>
          {props.snapPoints && <Drawer.Handle />}
          {props.isPlain ? (
            <>
              <Drawer.Title>{props.title}</Drawer.Title>
              <Drawer.Description>{props.description}</Drawer.Description>
              <Drawer.Close variant="outline">Done</Drawer.Close>
            </>
          ) : (
            <>
              <Drawer.Header
                expandable={props.onExpandedChange !== undefined}
                actions={(props.actions ?? []).map((label) => ({
                  id: label,
                  label,
                  icon: downloadIcon,
                  onSelect: () => props.onAction?.(label),
                }))}
              >
                <Drawer.Title {...own(props.titleId)} data-testid="title">
                  {props.title}
                </Drawer.Title>
                <Drawer.Description {...own(props.descriptionId)}>
                  {props.description}
                </Drawer.Description>
              </Drawer.Header>
              <Drawer.Body>
                {props.text}
                {props.nested && (
                  <Drawer.Root>
                    <Drawer.Trigger data-opens-nested="">{props.nested}</Drawer.Trigger>
                    <Drawer.Content>
                      <Drawer.Header>
                        <Drawer.Title>{props.nested}</Drawer.Title>
                      </Drawer.Header>
                    </Drawer.Content>
                  </Drawer.Root>
                )}
              </Drawer.Body>
              <Drawer.Footer>
                <Drawer.Close variant="outline">Done</Drawer.Close>
              </Drawer.Footer>
            </>
          )}
        </Drawer.Content>
      </Drawer.Root>
      {props.toast && <Toaster toaster={savedToast(props.toast)} />}
    </>,
    container,
  ),
);

test("gives its state to children and style given as functions", async () => {
  const dispose = mount(
    <Drawer.Root defaultOpen side="left">
      <Drawer.Content
        aria-label="Filters"
        style={(state) => ({ order: state.side === "left" ? 1 : 2 })}
      >
        {(state) => <p>From the {state.side}</p>}
      </Drawer.Content>
    </Drawer.Root>,
    document.body.appendChild(document.createElement("div")),
  );
  await expect
    .poll(() => document.querySelector(".culmen-drawer")?.textContent)
    .toBe("From the left");
  expect(document.querySelector<HTMLElement>(".culmen-drawer")!.style.order).toBe("1");
  dispose();
});
