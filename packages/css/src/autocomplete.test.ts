import "./autocomplete.css";
import { describeAutocomplete } from "@culmen/conformance/autocomplete";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/autocomplete";

describeAutocomplete(renderMarkup(spec), { scripted: false });
