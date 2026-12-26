import "./action-group.css";
import { describeActionGroup } from "@culmen/conformance/action-group";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/action-group";

describeActionGroup(renderMarkup(spec), { scripted: false });
