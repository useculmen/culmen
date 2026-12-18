import "./hover-card.css";
import { describeHoverCard, renderHoverCardMarkup } from "@culmen/conformance/hover-card";

describeHoverCard(renderHoverCardMarkup, { scripted: false });
