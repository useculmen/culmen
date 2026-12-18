import "./card.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeCard } from "@culmen/conformance/card";
import spec from "@culmen/core/specs/card";

describeCard(renderMarkup(spec));
