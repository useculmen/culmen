import "@culmen/css/field.css";
import "@culmen/css/slider.css";
import { describeSlider } from "@culmen/conformance/slider";
import { mount } from "../story-support/mount.tsx";
import { Slider } from "./slider.tsx";

describeSlider(({ class: className, ...props }, container) =>
  mount(<Slider {...props} className={className} />, container),
);
