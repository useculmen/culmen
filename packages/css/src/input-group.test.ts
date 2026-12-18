import "./field.css";
import "./input-group.css";
import { describeInputGroup } from "@culmen/conformance/input-group";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/input-group";

describeInputGroup(renderMarkup(spec), { scripted: false });
