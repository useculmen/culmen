import "./icon-button.css";
import "./code-block.css";
import { describeCodeBlock, renderCodeBlockMarkup } from "@culmen/conformance/code-block";

describeCodeBlock(renderCodeBlockMarkup, { scripted: false });
