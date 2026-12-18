import "./button.css";
import "./dialog.css";
import { describeDialog, renderDialogMarkup } from "@culmen/conformance/dialog";

describeDialog(renderDialogMarkup, { scripted: false });
