import "./activity-log.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeActivityLog } from "@culmen/conformance/activity-log";
import spec from "@culmen/core/specs/activity-log";

describeActivityLog(renderMarkup(spec));
