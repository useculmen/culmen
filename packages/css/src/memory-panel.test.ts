import "./memory-panel.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeMemoryPanel } from "@culmen/conformance/memory-panel";
import spec from "@culmen/core/specs/memory-panel";

describeMemoryPanel(renderMarkup(spec), { scripted: false });
