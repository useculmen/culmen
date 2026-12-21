import "./button.css";
import "./icon.css";
import "./icon-button.css";
import { describeIconButton, renderIconButtonMarkup } from "@culmen/conformance/icon-button";

describeIconButton(renderIconButtonMarkup, { scripted: false });
