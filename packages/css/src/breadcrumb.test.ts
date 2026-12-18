import "./breadcrumb.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeBreadcrumb } from "@culmen/conformance/breadcrumb";
import spec from "@culmen/core/specs/breadcrumb";

describeBreadcrumb(renderMarkup(spec));
