import "./button.css";
import "./icon.css";
import "./icon-button.css";
import "./scheduler.css";
import "./toggle.css";
import "./toggle-group.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeScheduler } from "@culmen/conformance/scheduler";
import spec from "@culmen/core/specs/scheduler";

describeScheduler(renderMarkup(spec), { scripted: false });
