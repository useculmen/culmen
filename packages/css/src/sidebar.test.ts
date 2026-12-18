import "./sidebar.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeSidebar } from "@culmen/conformance/sidebar";
import spec from "@culmen/core/specs/sidebar";

describeSidebar(renderMarkup(spec), { scripted: false });
