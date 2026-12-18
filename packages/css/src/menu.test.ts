import "./button.css";
import "./menu.css";
import { describeMenu, renderMenuMarkup } from "@culmen/conformance/menu";

describeMenu(renderMenuMarkup, { scripted: false });
