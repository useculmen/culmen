import "@culmen/css/highlight.css";
import { describeHighlight, highlightFixture } from "@culmen/conformance/highlight";
import { mount } from "../story-support/mount.tsx";
import { Highlight } from "./highlight.tsx";

describeHighlight(({ class: className, ...props }, container) =>
  mount(<Highlight {...highlightFixture} {...props} className={className} />, container),
);
