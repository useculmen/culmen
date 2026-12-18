import "./navigation-menu.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeNavigationMenu } from "@culmen/conformance/navigation-menu";
import spec from "@culmen/core/specs/navigation-menu";

describeNavigationMenu(renderMarkup(spec), { scripted: false });
