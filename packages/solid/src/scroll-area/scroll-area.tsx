import type { ComponentProps } from "solid-js";
import { omit } from "solid-js";
import {
  ScrollArea as UiScrollArea,
  ScrollAreaContent as UiContent,
  ScrollAreaScrollbar as UiScrollbar,
  ScrollAreaThumb as UiThumb,
  ScrollAreaViewport as UiViewport,
} from "@ui-sdk/solid/scroll-area";

type Classed<P> = Omit<P, "class"> & { class?: string };

export type ScrollAreaRootProps = Classed<ComponentProps<typeof UiScrollArea>>;
export type ScrollAreaViewportProps = Classed<ComponentProps<typeof UiViewport>>;
export type ScrollAreaContentProps = Classed<ComponentProps<typeof UiContent>>;
export type ScrollAreaScrollbarProps = Classed<
  Omit<ComponentProps<typeof UiScrollbar>, "children">
>;

function Root(props: ScrollAreaRootProps) {
  const rest = omit(props, "class");
  return <UiScrollArea {...rest} class={["culmen-scroll-area", props.class]} />;
}

function Viewport(props: ScrollAreaViewportProps) {
  const rest = omit(props, "class");
  return (
    <UiViewport tabindex={0} {...rest} class={["culmen-scroll-area__viewport", props.class]} />
  );
}

function Content(props: ScrollAreaContentProps) {
  const rest = omit(props, "class");
  return <UiContent {...rest} class={["culmen-scroll-area__content", props.class]} />;
}

function Scrollbar(props: ScrollAreaScrollbarProps) {
  const rest = omit(props, "class");
  return (
    <UiScrollbar {...rest} class={["culmen-scroll-area__scrollbar", props.class]}>
      <UiThumb class="culmen-scroll-area__thumb" />
    </UiScrollbar>
  );
}

export const ScrollArea = { Root, Viewport, Content, Scrollbar };
