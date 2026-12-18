import "./empty.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeEmpty } from "@culmen/conformance/empty";
import spec from "@culmen/core/specs/empty";

describeEmpty(renderMarkup(spec));
