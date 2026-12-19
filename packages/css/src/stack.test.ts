import "./stack.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeStack } from "@culmen/conformance/stack";
import spec from "@culmen/core/specs/stack";

describeStack(renderMarkup(spec));
