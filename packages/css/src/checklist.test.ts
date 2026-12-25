import "./checklist.css";
import { describeChecklist, renderChecklistMarkup } from "@culmen/conformance/checklist";

describeChecklist(renderChecklistMarkup, { scripted: false });
