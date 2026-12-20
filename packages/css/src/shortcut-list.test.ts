import "./shortcut-list.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeShortcutList } from "@culmen/conformance/shortcut-list";
import spec from "@culmen/core/specs/shortcut-list";

describeShortcutList(renderMarkup(spec));
