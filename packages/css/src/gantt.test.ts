import "./button.css";
import "./gantt.css";
import "./icon.css";
import "./toggle.css";
import "./toggle-group.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeGantt } from "@culmen/conformance/gantt";
import spec from "@culmen/core/specs/gantt";

describeGantt(renderMarkup(spec), { scripted: false });
