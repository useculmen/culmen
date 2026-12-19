import "./checkpoint.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeCheckpoint } from "@culmen/conformance/checkpoint";
import spec from "@culmen/core/specs/checkpoint";

describeCheckpoint(renderMarkup(spec));
