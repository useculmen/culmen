import "@culmen/css/button.css";
import "@culmen/css/drawer.css";
import { describeDrawer } from "@culmen/conformance/drawer";
import { mount } from "../story-support/mount.tsx";
import { Drawer } from "./index.ts";

describeDrawer((props, container) =>
  mount(
    <Drawer.Root
      defaultOpen={props.defaultOpen ?? false}
      side={props.side ?? "right"}
      {...(props.snapPoints && { snapPoints: props.snapPoints })}
      onSnapPointChange={(point) => props.onSnapPointChange?.(point)}
    >
      <Drawer.Trigger>Filters</Drawer.Trigger>
      <Drawer.Content
        className={props.class}
        {...(props.snapPoints && { style: { blockSize: "80%" } })}
      >
        {props.snapPoints && <Drawer.Handle />}
        <Drawer.Title>{props.title}</Drawer.Title>
        <Drawer.Description>{props.description}</Drawer.Description>
        <Drawer.Close variant="outline">Close</Drawer.Close>
      </Drawer.Content>
    </Drawer.Root>,
    container,
  ),
);
