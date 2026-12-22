import "./checkbox-group.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeCheckboxGroup } from "@culmen/conformance/checkbox-group";
import spec from "@culmen/core/specs/checkbox-group";

describeCheckboxGroup(renderMarkup(spec), { scripted: false });
