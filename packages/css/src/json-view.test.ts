import "./json-view.css";
import { describeJsonView, renderJsonViewMarkup } from "@culmen/conformance/json-view";

describeJsonView(renderJsonViewMarkup, { scripted: false });
