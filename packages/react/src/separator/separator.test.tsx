import "@culmen/css/separator.css";
import { describeSeparator } from "@culmen/conformance/separator";
import { mount } from "../story-support/mount.tsx";
import { Separator } from "./index.ts";

describeSeparator(({ class: className, ...props }, container) =>
  mount(<Separator {...props} className={className} />, container),
);
