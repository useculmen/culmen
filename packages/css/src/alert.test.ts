import "./alert.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeAlert } from "@culmen/conformance/alert";
import spec from "@culmen/core/specs/alert";

describeAlert(renderMarkup(spec));
