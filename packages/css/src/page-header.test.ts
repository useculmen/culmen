import "./page-header.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describePageHeader } from "@culmen/conformance/page-header";
import spec from "@culmen/core/specs/page-header";

describePageHeader(renderMarkup(spec));
