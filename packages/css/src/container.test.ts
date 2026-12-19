import "./container.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeContainer } from "@culmen/conformance/container";
import spec from "@culmen/core/specs/container";

describeContainer(renderMarkup(spec));
