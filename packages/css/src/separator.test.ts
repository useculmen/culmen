import "./separator.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeSeparator } from "@culmen/conformance/separator";
import spec from "@culmen/core/specs/separator";

describeSeparator(renderMarkup(spec), { scripted: false });
