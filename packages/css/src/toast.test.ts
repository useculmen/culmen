import "./button.css";
import "./toast.css";
import { describeToast, renderToastMarkup } from "@culmen/conformance/toast";

describeToast(renderToastMarkup, { scripted: false });
