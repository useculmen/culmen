import "./tabs.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeTabs } from "@culmen/conformance/tabs";
import spec from "@culmen/core/specs/tabs";

describeTabs(renderMarkup(spec), { scripted: false });
