import "./button.css";
import "./button-group.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeButtonGroup } from "@culmen/conformance/button-group";
import spec from "@culmen/core/specs/button-group";

describeButtonGroup(renderMarkup(spec));
