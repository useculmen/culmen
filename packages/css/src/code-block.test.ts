import "./button.css";
import "./code-block.css";
import { describeCodeBlock } from "@culmen/conformance/code-block";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/code-block";

describeCodeBlock(renderMarkup(spec), { scripted: false });
