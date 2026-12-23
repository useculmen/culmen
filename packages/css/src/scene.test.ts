import "./scene.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeScene } from "@culmen/conformance/scene";
import spec from "@culmen/core/specs/scene";

describeScene(renderMarkup(spec));
