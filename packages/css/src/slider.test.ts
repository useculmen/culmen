import "./field.css";
import "./slider.css";
import { describeSlider } from "@culmen/conformance/slider";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/slider";

describeSlider(renderMarkup(spec), { scripted: false });
