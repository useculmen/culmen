import "./progress.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeProgress } from "@culmen/conformance/progress";
import spec from "@culmen/core/specs/progress";

describeProgress(renderMarkup(spec), { scripted: false });
