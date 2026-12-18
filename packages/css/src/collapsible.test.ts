import "./collapsible.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeCollapsible } from "@culmen/conformance/collapsible";
import spec from "@culmen/core/specs/collapsible";

describeCollapsible(renderMarkup(spec), { scripted: false });
