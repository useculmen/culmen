import "./range-slider.css";
import { describeRangeSlider } from "@culmen/conformance/range-slider";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/range-slider";

describeRangeSlider(renderMarkup(spec), { scripted: false });
