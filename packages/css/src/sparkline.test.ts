import "./sparkline.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeSparkline } from "@culmen/conformance/sparkline";
import spec from "@culmen/core/specs/sparkline";

describeSparkline(renderMarkup(spec));
