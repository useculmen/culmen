import "./kbd.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeKbd } from "@culmen/conformance/kbd";
import spec from "@culmen/core/specs/kbd";

describeKbd(renderMarkup(spec));
