import "./toggle.css";
import "./toggle-group.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeToggleGroup } from "@culmen/conformance/toggle-group";
import spec from "@culmen/core/specs/toggle-group";

describeToggleGroup(renderMarkup(spec), { scripted: false });
