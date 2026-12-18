import "./inline-citation.css";
import { describeInlineCitation } from "@culmen/conformance/inline-citation";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/inline-citation";

describeInlineCitation(renderMarkup(spec), { scripted: false });
