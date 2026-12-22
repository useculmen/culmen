import "./diff-view.css";
import { describeDiffView, renderDiffViewMarkup } from "@culmen/conformance/diff-view";

describeDiffView(renderDiffViewMarkup, { scripted: false });
