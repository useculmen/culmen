import "./request-form.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeRequestForm } from "@culmen/conformance/request-form";
import spec from "@culmen/core/specs/request-form";

describeRequestForm(renderMarkup(spec));
