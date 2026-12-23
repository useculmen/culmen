import "@culmen/css/range-slider.css";
import { describeRangeSlider } from "@culmen/conformance/range-slider";
import { mount } from "../story-support/mount.tsx";
import { RangeSlider } from "./range-slider.tsx";

describeRangeSlider(({ class: className, ...props }, container) =>
  mount(<RangeSlider {...props} className={className} />, container),
);
