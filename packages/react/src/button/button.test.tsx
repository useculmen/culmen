import "@culmen/css/button.css";
import { describeButton } from "@culmen/conformance/button";
import { mount } from "../story-support/mount.tsx";
import { Button } from "./button.tsx";

describeButton(({ class: className, onClick, ...props }, container) =>
  mount(
    <Button {...props} className={className} onClick={(event) => onClick?.(event.nativeEvent)} />,
    container,
  ),
);
