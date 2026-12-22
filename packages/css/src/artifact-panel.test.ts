import "./artifact-panel.css";
import { describeArtifactPanel } from "@culmen/conformance/artifact-panel";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/artifact-panel";

describeArtifactPanel(renderMarkup(spec), { scripted: false });
