import "./menubar.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeMenubar } from "@culmen/conformance/menubar";
import spec from "@culmen/core/specs/menubar";

describeMenubar(renderMarkup(spec), { scripted: false });
