import "./carousel.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeCarousel } from "@culmen/conformance/carousel";
import spec from "@culmen/core/specs/carousel";

describeCarousel(renderMarkup(spec), { scripted: false });
