import { resizableMessages } from "@culmen/core";
import { omit, type ComponentProps } from "solid-js";
import {
  Resizable as UiResizable,
  ResizableHandle as UiResizableHandle,
  ResizablePanel as UiResizablePanel,
} from "@ui-sdk/solid/resizable";
import { useMessages } from "../locale/locale.tsx";
import { attributeChanges } from "../change.ts";

type Classed<P> = Omit<P, "class"> & { class?: string };

export type ResizableRootProps = Classed<ComponentProps<typeof UiResizable>>;
export type ResizablePanelProps = Classed<ComponentProps<typeof UiResizablePanel>>;
export type ResizableHandleProps = Classed<ComponentProps<typeof UiResizableHandle>>;

function Root(props: ResizableRootProps) {
  const rest = omit(attributeChanges(props, "onLayoutChange"), "class");
  return <UiResizable {...rest} class={["culmen-resizable", props.class]} />;
}

function Panel(props: ResizablePanelProps) {
  const rest = omit(props, "class");
  return <UiResizablePanel {...rest} class={["culmen-resizable__panel", props.class]} />;
}

function Handle(props: ResizableHandleProps) {
  const { t } = useMessages(resizableMessages);
  const rest = omit(props, "class");
  return (
    <UiResizableHandle
      aria-label={t("resizable.handle")}
      {...rest}
      class={["culmen-resizable__handle", props.class]}
    />
  );
}

export const Resizable = { Root, Panel, Handle };
