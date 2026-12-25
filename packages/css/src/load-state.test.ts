import "./load-state.css";
import { describeLoadState, renderLoadStateMarkup } from "@culmen/conformance/load-state";

describeLoadState(renderLoadStateMarkup, { scripted: false });
