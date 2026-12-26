import "./form.css";
import { describeForm } from "@culmen/conformance/form";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/form";

describeForm(renderMarkup(spec), { scripted: false });
