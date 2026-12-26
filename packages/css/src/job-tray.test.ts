import "./job-tray.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeJobTray } from "@culmen/conformance/job-tray";
import spec from "@culmen/core/specs/job-tray";

describeJobTray(renderMarkup(spec));
