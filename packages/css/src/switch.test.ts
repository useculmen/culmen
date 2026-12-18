import "./switch.css";
import { describeSwitch } from "@culmen/conformance/switch";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/switch";

describeSwitch(renderMarkup(spec), { scripted: false });
